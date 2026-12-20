# MBTI 테스트 개발 가이드

이 폴더에서 코드를 만들거나 고칠 때 따르는 규칙이다. 기능, 화면, 수치의 기준은 기획서 `docs/prd.md`(v1.3)이고, 이 문서는 그 기획을 코드로 옮기는 방법을 정한다. 둘이 어긋나면 기획서를 따른다.

P0(F-01~F-17)이 구현되어 있다. 새 파일은 아래 폴더 구조와 의존 방향을 따른다.

## 명령

모든 명령은 이 폴더(`web/mbti-test`)에서 실행한다. `package.json`의 scripts를 이 이름으로 정의한다.

```powershell
npm install                 # 처음 한 번, 의존성 바뀐 뒤
npm run dev                 # 개발 서버 http://localhost:3000
npm run lint                # ESLint
npm run test                # Vitest 단위 테스트 (판정, s 파라미터, 통계 계산, 콘텐츠 검사)
npm run test:e2e            # Playwright 화면 흐름 (모바일 375×667, PC 1280×800)
npm run check:content       # content/*.json 길이·개수·키 규칙 검사 (PRD F-07, 7.1). tests/unit/content.test.ts만 실행
npm run build               # 프로덕션 빌드. check:content가 먼저 돌고 실패하면 빌드 중단
```

### 환경 변수

| 이름 | 쓰는 곳 | 메모 |
|---|---|---|
| `SUPABASE_URL` | 서버 | 개발은 개발용 Supabase 프로젝트 주소 |
| `SUPABASE_SERVICE_ROLE_KEY` | 서버만 | 절대 `NEXT_PUBLIC_`을 붙이지 않는다 |
| `NEXT_PUBLIC_SITE_URL` | 공유 링크, 미리보기 이미지의 절대 주소 | 개발은 `http://localhost:3000` |
| `NEXT_PUBLIC_GA_ID` | GA4 | 비어 있으면 분석 이벤트를 보내지 않는다 |
| `NEXT_PUBLIC_STATIC_SITE` | GitHub Pages 정적 빌드 | `"1"`이면 정적 빌드(아래 "GitHub Pages 테스트 배포"). 워크플로만 켠다 |
| `NEXT_PUBLIC_BASE_PATH` | 정적 빌드의 하위 경로 | Pages는 `/claude-mbti`. 워크플로가 `configure-pages`에서 받아 넣는다 |
| `NEXT_PUBLIC_SUPABASE_URL` | 정적 빌드의 기록·통계 | 테스트용 Supabase 프로젝트 주소. 공개 저장소의 Actions Variables에 둔다 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 정적 빌드의 기록·통계 | 공개(publishable 또는 예전 anon) 키. service role 키를 넣으면 안 된다 |

- `.env.local`은 git에 넣지 않고, 값 없이 이름만 적은 `.env.example`을 넣는다.
- 개발·테스트에서 운영 DB를 쓰지 않는다. 운영 키는 배포 환경(Vercel) 설정에만 둔다. 시험 결과가 실제 통계에 섞이면 되돌릴 방법이 없다.
- Supabase 환경 변수가 없으면 개발 서버(`npm run dev`)는 메모리 저장소를 쓴다(서버를 끄면 사라짐). 운영 서버(`next start`, 배포)는 기록·통계 API가 503을 돌려주고, 화면은 PRD의 "통계를 불러오지 못했어요" 상태로 동작한다. 저장소 선택은 `server/results-repo.ts` 한 곳에서 한다.
- DB 스키마는 `supabase/migrations/`의 SQL을 개발용 Supabase 프로젝트에 적용한다. 서버는 테이블에 직접 쓰지 않고 `record_result`, `type_counts` 함수(RPC)를 부른다.
- 배포(Vercel 프로젝트 연결, 도메인, 운영 환경 변수)는 사용자에게 확인을 받은 뒤 한다.

### GitHub Pages 테스트 배포 (PRD 6.1)

- 공개 저장소 `claude-mbti`(이 폴더 내용이 저장소 맨 위)의 `main`에 push하면 `.github/workflows/deploy-pages.yml`이 정적 빌드해 Pages에 올린다. 올리는 방법은 저장소 루트 `CLAUDE.md`에 있다.
- 정적 빌드는 `output: "export"`, `basePath`, `trailingSlash: true`(`next.config.ts`)이고, 워크플로가 빌드 전에 `app/api`를 지운다. 그래서 서버 기능은 브라우저가 한다: 카드는 `client/card-canvas.ts`, 기록·통계는 `client/supabase-rest.ts`. 어느 쪽을 쓸지는 `lib/site.ts`의 `STATIC_SITE`로만 가른다.
- 브라우저용 카드(`client/card-canvas.ts`)는 서버용(`server/card/images.tsx`의 `renderCard`)과 모양이 같아야 한다. 한쪽을 고치면 다른 쪽도 고친다.
- `history.pushState`처럼 Next 라우터를 거치지 않는 주소에는 basePath와 끝의 `/`가 붙지 않는다. 지금 주소(`window.location.pathname`)를 바탕으로 만들거나 `lib/site.ts`의 `resultPath`를 쓴다.
- 정적 빌드에서 Supabase를 쓰려면 테스트용 프로젝트에 `supabase/migrations/`를 적용한 뒤 `supabase/pages-test/anon-access.sql`을 실행한다. 이 SQL은 공개 키로 함수를 부르게 열어 주므로 운영 DB에는 실행하지 않는다.
- 로컬에서 정적 빌드를 재현하려면 `app/api`를 잠시 빼고 위 환경 변수를 넣어 `npm run build` 한다(결과는 `out/`). Git Bash에서는 `MSYS_NO_PATHCONV=1`을 함께 줘야 `/claude-mbti`가 Windows 경로로 바뀌지 않는다. 끝나면 `app/api`를 되돌린다.

## 기술 스택

| 영역 | 쓰는 것 | 메모 |
|---|---|---|
| 런타임 | Node.js Active LTS | 설치한 버전을 `package.json`의 `engines`와 `.nvmrc`에 고정한다 |
| 프레임워크 | Next.js (App Router) + React | 만들 때의 최신 안정 버전을 `package.json`에 고정한다. Pages Router는 쓰지 않는다 |
| 언어 | TypeScript, `strict: true` | |
| 스타일 | Tailwind CSS 4.x | 디자인 토큰은 `app/globals.css`의 `@theme`에만 둔다 |
| DB | Supabase (PostgreSQL), `@supabase/supabase-js` | 서버 코드에서만 쓴다 |
| 결과·미리보기 이미지 | `next/og` (`ImageResponse`) | woff2를 읽지 못하므로 `pretendard` 패키지의 woff(`dist/web/static/woff`)를 읽는다. 배포 묶음 포함은 `next.config.ts`의 `outputFileTracingIncludes` |
| 아이콘 | `lucide-react` | 필요한 아이콘만 import |
| 글꼴 | Pretendard Variable (SIL OFL), `pretendard` 패키지 | 웹 글꼴은 `app/layout.tsx`에서 dynamic subset CSS를 import한다(woff2 조각, `font-display: swap`) |
| 분석 | GA4, `next/script`로 불러옴 | 별도 패키지 없이 `client/analytics.ts`에서만 호출 |
| 공유 | Web Share API, Clipboard API | 브라우저 기본 기능만. 카카오톡 SDK 등 앱 전용 공유는 넣지 않는다 (PRD v1.1) |
| 단위 테스트 | Vitest | |
| 화면 테스트 | Playwright | |
| 린트·포맷 | ESLint (Next.js 기본 설정) + Prettier | 한 줄 100자 |

- 위 표에 없는 외부 패키지는 넣기 전에 사용자에게 묻는다. 차트, 상태 관리, 날짜, 검증(zod 등) 라이브러리는 기본으로 쓰지 않는다. PRD 5.9의 첫 로딩 JavaScript 예산(gzip 150KB) 때문이다.
- 광고 스크립트와 광고 영역은 넣지 않는다 (PRD v1.1 결정).

## 구조와 의존 방향

```
web/mbti-test/
  app/
    layout.tsx                    공통 레이아웃, 글꼴, 기본 메타데이터, 푸터 고지, 토스트, GA4
    opengraph-image.tsx           F-15 시작 화면 미리보기 이미지
    not-found.tsx                 S-08 (상단 바 포함)
    (site)/                       상단 바가 있는 화면 묶음 (주소에는 나타나지 않음)
      layout.tsx                  상단 바
      page.tsx                    S-01 시작
      result/[type]/page.tsx      S-04 결과 (generateStaticParams로 16장 정적 생성, 없는 유형은 404)
      result/[type]/opengraph-image.tsx   F-15 유형별 미리보기 이미지 (빌드 때 생성)
      stats/page.tsx              S-05 통계
      about/page.tsx              S-07 안내
    test/page.tsx                 S-02 질문, S-03 분석 중 (상단 바 없음)
    api/results/route.ts          POST 결과 기록 (F-12)
    api/stats/route.ts            GET 통계 (F-13, F-14)
    api/card/route.ts             GET 결과 카드 PNG (F-09)
    sitemap.ts, robots.ts         F-15
    globals.css                   Tailwind, @theme 디자인 토큰
  components/                     화면 조각: TestRunner, ScaleButtons, ProgressBar, AxisBars,
                                  ResultParts, ResultStats, StatsView, Dialog, Toast, StartTest …
  lib/                            순수 함수 (React, Next, 브라우저, DB 없음)
    types.ts                      Axis, TypeCode 같은 공용 타입과 값 목록
    constants.ts                  PRD 수치 (시간, 기준 인원, 이미지 크기)
    scoring.ts                    판정 F-06
    score-param.ts                s 파라미터 만들기·읽기·검증
    stats.ts                      비율, 순위, 30명 기준
    content.ts                    questions.json, scale.json 읽기와 타입
    profiles.ts                   types.json 읽기 (질문 화면 번들에 넣지 않으려고 분리)
    groups.ts                     그룹 이름, 색(HEX는 이미지 렌더러용), 축 글자 이름
    validate.ts                   API 입력 검증
    site.ts                       서비스 이름, 고지 문구, 주소, 문의처 같은 설정값
  client/                         브라우저 전용 (localStorage, navigator, GA, fetch)
    storage.ts                    F-05, mbti-test:* 키
    share.ts                      F-09, F-10, 인앱 브라우저 감지
    analytics.ts                  F-17
    api.ts                        결과 기록(1회 재시도), 통계 불러오기
    supabase-rest.ts              정적 빌드 전용: 브라우저가 Supabase 함수를 직접 부른다 (PRD 6.1)
    card-image.ts                 카드 이미지 가져오기: 서버 /api/card 또는 브라우저 그리기
    card-canvas.ts                정적 빌드 전용: 카드를 Canvas로 그린다 (server/card/images.tsx와 같은 모양)
    result-mode.ts                F-11 내 결과 / 친구 결과 / 둘러보기 판단
  server/                         서버 전용 (import "server-only")
    db.ts                         Supabase 클라이언트
    results-repo.ts               Supabase 저장소, 개발용 메모리 저장소
    stats.ts                      집계와 5분 캐시
    card/                         카드·미리보기 이미지 그리기, 글꼴 읽기
  content/                        questions.json, scale.json, types.json
  supabase/migrations/            SQL 마이그레이션
  supabase/pages-test/            테스트용 Supabase에만 쓰는 SQL (공개 키 권한)
  .github/workflows/              GitHub Pages 배포 (공개 저장소 claude-mbti에서 동작)
  tests/unit/                     Vitest (content.test.ts가 check:content)
  tests/e2e/                      Playwright
```
- 의존은 한 방향이다: `app` → `components` → `lib`, `client`. `app`의 서버 코드와 API → `server` → `lib`.
- `lib/`는 프로젝트의 다른 폴더를 import하지 않고, React·Next·`window`·DB를 쓰지 않는다. 그래서 브라우저와 서버가 같은 판정 코드를 쓰고, Vitest로 바로 검사할 수 있다.
- `server/` 파일은 첫 줄에 `import "server-only"`를 둔다. 클라이언트 컴포넌트가 실수로 import하면 빌드가 실패하게 하기 위해서다.
- `client/`는 `"use client"` 컴포넌트에서만 import한다.
- 화면 ID(S-xx)와 기능 ID(F-xx)를 파일 첫머리 주석에 적는다.

## 개발 원칙

### 1. 기획서가 기준이다

- 수치는 PRD 값을 그대로 쓴다: 12문항, 5점 척도와 점수(+2~−2), 동점은 뒤 글자, 비율 공식(50 + |점수| × 50 ÷ 6), 통계 공개 30명, 통계 캐시 5분, 분석 중 0.8~1.5초, 선택 표시 200ms, 전환 250ms, 진행 막대 300ms, 진행 저장 7일, 이미지 생성 제한 5초.
- 화면 문구는 PRD 5.3의 문장을 그대로 쓴다. 바꾸고 싶으면 PRD도 함께 고친다.
- 기획과 다르게 만들어야 할 이유가 생기면 코드를 고치기 전에 사용자에게 알린다. 바꾸기로 하면 PRD의 해당 절과 변경 이력, 부록 A를 고친다.
- P0(F-01~F-17)부터 만든다. P1(F-19~F-21)은 P0이 끝난 뒤에, P2(F-22~F-24)는 정식 출시 전에는 손대지 않는다. F-18은 삭제된 번호라 다시 쓰지 않는다.

### 2. 판정은 한 곳에서, 순수하게

- 답 → 점수 → 유형 계산은 `lib/scoring.ts`에만 둔다. 컴포넌트나 API에서 따로 계산하지 않는다.
- 서버는 브라우저가 보낸 유형을 믿지 않고, 답 12개로 `lib/scoring.ts`를 써서 다시 계산한다.
- `s` 파라미터를 만들고 읽는 일은 `lib/score-param.ts`만 한다. 잘못된 `s`는 오류를 던지지 않고 "없음"으로 돌려서, 화면이 둘러보기 방식으로 떨어지게 한다 (PRD 4.4, F-08).
- 척도의 값·문구·점수는 `content/scale.json` 한 곳에서 읽는다. 코드에 `+2`, `"매우 그렇다"` 같은 값을 다시 적지 않는다.
- 문항을 고치면 `questions.json`의 `version`을 올린다. 옛 버전의 진행 기록은 버리고(F-05), API는 409를 돌려준다.

### 3. 콘텐츠는 데이터로, 직접 쓴 것만

- 문항, 유형 설명, 척도는 `content/*.json`에 둔다. 컴포넌트에 유형 설명 문장을 직접 쓰지 않는다.
- `check:content`(`tests/unit/content.test.ts`)가 PRD 7.1의 규칙(개수, 글자 수, 축마다 앞 글자 키 2개·뒤 글자 키 1개, 16유형 모두 있음)과 `lib/groups.ts`의 색이 `globals.css`와 같은지 검사한다. 규칙을 바꾸면 PRD와 이 테스트를 함께 고친다.
- 문항, 별칭, 설명은 직접 쓴다. 공식 검사 문항이나 다른 성격 유형 사이트의 별칭·설명·그림 스타일을 옮기지 않는다 (PRD 8.3 위험 요소 1).
- 서비스 이름 "MBTI 테스트"와 비공식 고지 문구는 `lib/site.ts`에만 적고 모든 곳에서 그 값을 쓴다. 이름을 바꿔야 할 때 한 곳만 고치기 위해서다.
- 비공식 고지는 시작 화면 부제, 결과 페이지, 모든 페이지 푸터에서 빠지면 안 된다 (문구는 `lib/site.ts`의 `DISCLAIMER`, 푸터는 `components/Footer.tsx`).

### 4. 결과는 어떤 경우에도 보여 준다

- 결과 기록(F-12)과 통계(F-13, F-14)가 실패해도 결과 화면은 정상으로 나온다. 기록은 1회 재시도 후 조용히 포기한다.
- 질문 진행 중에는 네트워크를 쓰지 않는다. 문항 데이터는 페이지에 포함한다.
- 저장·공유는 PRD F-09, F-10의 순서대로 내려간다: 다운로드 → 공유 시트 → 길게 눌러 저장(M-03), 공유 시트 → 클립보드 → 직접 복사(M-04). 기능이 있는지 검사(`navigator.canShare` 등)해서 고르고, 브라우저 이름만 보고 가정하지 않는다. 인앱 브라우저 감지는 `client/share.ts` 한 곳에서만 한다.
- 사용자가 공유 시트를 닫은 것(`AbortError`)은 오류로 보여 주지 않는다.
- 오류는 토스트가 아니라 해당 영역 안의 문장과 [다시 시도]로 보여 준다 (PRD 5.6).

### 5. 데이터와 개인정보

- DB 쓰기는 `app/api/results`를 거쳐서만 한다. 브라우저에서 Supabase에 직접 접근하지 않는다. 예외는 GitHub Pages 테스트 배포(`client/supabase-rest.ts`, 테스트용 DB만)다.
- 테이블에는 RLS를 켜고 공개(anon) 정책을 만들지 않는다. 서버만 service role 키로 접근한다.
- API 입력은 `lib/validate.ts`로 검사하고, 틀리면 400과 `{ "error": "코드" }`를 돌려준다. SQL을 문자열로 이어 붙이지 않는다.
- IP 주소, 이름, 이메일 같은 개인정보를 저장하지 않는다. 익명 ID도 GA로 보내지 않는다 (PRD 7.5).
- 스키마는 `supabase/migrations/`에 SQL 파일을 더해서만 바꾼다. 이미 쌓인 결과를 지우는 마이그레이션은 만들지 않는다.
- 시각은 DB에 UTC(`timestamptz`)로 저장하고, 화면에는 한국 시간으로 보여 준다.

### 6. 모바일 우선, 접근성은 기본

- 375×667에서 먼저 만들고 768px, 1024px 구간을 더한다 (PRD 5.5). 최소 너비 320px에서 가로 스크롤이 생기면 안 된다.
- 색, 글자 크기, 간격, 모서리는 PRD 5.7을 옮긴 `@theme` 토큰만 쓴다. 컴포넌트에 `bg-[#4F46E5]` 같은 임의 값을 쓰지 않는다. 막대 채움 너비처럼 값이 계산되는 경우에만 `style`을 쓴다.
- 누를 수 있는 것은 `<button>`이나 `<a>`로 만든다. `div`에 `onClick`을 달지 않는다.
- 터치 영역 44×44px 이상, 포커스 외곽선 유지(`outline: none` 금지), 키보드로 모든 기능 사용(질문은 1~5 키, 대화상자 ESC).
- 애니메이션은 `prefers-reduced-motion`에서 꺼지거나 짧은 페이드로 바뀌어야 한다.
- 색만으로 정보를 주지 않는다. 성향 막대와 통계 막대에는 비율 숫자를 글자로 함께 둔다.

### 7. 성능 (PRD 5.9)

- 컴포넌트는 기본으로 서버 컴포넌트로 만들고, 상태나 브라우저 API가 필요한 가장 작은 조각에만 `"use client"`를 붙인다.
- 결과 페이지 16장은 정적 생성한다. 통계처럼 바뀌는 값만 클라이언트에서 불러온다.
- 차트 라이브러리 없이 CSS로 막대를 그린다.
- 통계 API는 5분 캐시, 카드 이미지는 1년 캐시 헤더를 준다. 같은 요청이 매번 DB나 이미지 렌더러를 부르지 않게 한다.
- 참여자 수, 통계처럼 늦게 오는 값은 자리를 미리 잡아서 화면이 밀리지 않게 한다 (CLS 0.1 이하).

## 코드 스타일

- TypeScript `strict`. `any`를 쓰지 않는다. 바깥에서 들어온 값은 `unknown`으로 받아 검사한 뒤 좁힌다. `!`(non-null 단언)는 테스트 밖에서 쓰지 않는다.
- 타입은 `type`으로 쓴다. 정해진 값 묶음은 enum 대신 문자열 유니온으로 쓴다 (`type Axis = "EI" | "SN" | "TF" | "JP"`).
- 파일 이름: 컴포넌트는 `PascalCase.tsx`(`ScaleButtons.tsx`), 그 밖은 `kebab-case.ts`(`score-param.ts`). Next.js가 정한 파일 이름(`page.tsx`, `route.ts` 등)은 그대로 쓴다.
- 이름: 함수·변수 `camelCase`, 컴포넌트·타입 `PascalCase`, 모듈 상수 `UPPER_SNAKE`. 코드 식별자는 영어로 쓴다.
- export는 named export만 쓴다. Next.js가 default export를 요구하는 파일(`page`, `layout`, `not-found`, `opengraph-image` 등)만 예외다.
- import는 `@/lib/...`처럼 경로 별칭으로 쓰고 `../../` 상대 경로를 쓰지 않는다. 같은 폴더 안은 `./`를 써도 된다.
- 의미 있는 숫자는 이름 붙은 상수로 한 곳에 두고, 단위와 PRD 근거를 주석으로 적는다 (`const STATS_MIN_PARTICIPANTS = 30; // F-13`).
- 주석과 문서 주석은 한국어로, 코드만 봐서는 알 수 없는 "왜"를 적는다. 파일 첫머리에 무엇을 하는 파일인지와 관련 화면·기능 ID를 적는다.
- 화면 문구는 한국어 해요체로 쓴다. 맞춤법과 띄어쓰기는 PRD 문장을 기준으로 한다.
- API 응답은 성공 시 데이터 객체, 실패 시 `{ "error": "코드" }`와 알맞은 HTTP 상태(400, 409, 429, 503)로 통일한다. 서버 예외 메시지를 그대로 클라이언트에 보내지 않는다.
- `console.log` 디버깅 코드를 남기지 않는다. 서버 오류는 `console.error`로 남긴다.
- Prettier가 정한 모양을 손으로 바꾸지 않는다.

## 테스트

- `lib/`를 바꾸면 Vitest 테스트도 함께 고치거나 더한다. 버그를 고칠 때는 그 버그를 재현하는 테스트를 먼저 쓴다.
- 판정 테스트 (F-06 완료 조건): 축마다 응답 조합 125개(5³) 전수 검사, 시드를 고정한 무작위 12문항 응답 10,000개, 동점이 뒤 글자로 가는지, 16유형이 모두 나오는지.
- `s` 파라미터: 올바른 값, 범위 밖, 유형과 안 맞는 값, 형식이 깨진 값이 모두 의도대로 처리되는지.
- 통계: 비율 합이 100%(±0.5%), 순위, 30명 기준.
- 무작위 값은 시드를 고정한 생성기로 만든다. 실패한 테스트를 같은 입력으로 다시 돌릴 수 있어야 한다.
- Playwright는 PRD 4.2~4.4 플로우를 모바일(375×667)과 PC(1280×800)에서 돌린다. 포트 3100의 개발 서버를 쓰고, 이미 떠 있으면 그 서버를 쓴다. 첫 화면은 하이드레이션 전에 누르지 않도록 `networkidle`까지 기다린다. API는 `page.route()`로 가짜 응답을 줘서 DB 없이 돈다. 기록·통계 실패 상태도 가짜 응답으로 검사한다.
- 실제 기기 확인(카카오톡·인스타그램 인앱, iOS Safari, Android Chrome)은 베타 마일스톤의 수동 체크리스트로 한다 (PRD 8.2).
- 테스트는 운영 DB에 연결하지 않는다.

## Next.js 설정 메모

- 이 Next.js(16.x)는 학습 데이터와 다른 점이 많다. API를 쓰기 전에 `node_modules/next/dist/docs/`를 확인한다 (예: `params`는 Promise, 전역 타입 `PageProps<"/result/[type]">`, `next lint` 없음).
- `next.config.ts`에서 `agentRules: false`, `experimental.agentUpgrade: false`로 `next dev`가 `AGENTS.md`를 만들지 않게 했다. 개발 가이드는 이 파일 하나다.
- 정적 페이지에서 `useSearchParams`를 쓰는 컴포넌트는 `<Suspense>`로 감싸고, 대체 화면은 같은 크기로 자리를 잡는다.
- 질문 화면은 `window.history.pushState`로 질문마다 기록을 쌓는다(Next 라우터와 연동됨). 끝나면 쌓은 만큼 `history.go`로 되돌아간 뒤 라우터가 도착한 것을 확인하고 결과 주소로 교체한다 (`components/TestRunner.tsx`).

## 작업을 마칠 때

- `npm run lint`, `npm run test`, `npm run check:content`, `npm run build`가 모두 통과한다. 화면을 바꿨다면 `npm run test:e2e`도 통과한다.
- 수치, 문구, 기능 범위를 바꿨다면 PRD에도 반영했다.
- 진행 상황이 바뀌었다면 저장소 루트 `CLAUDE.md`의 MBTI 테스트 항목을 고쳤다.
- 커밋 메시지는 `MBTI 테스트: <한국어 요약>` 형식으로 쓴다.
