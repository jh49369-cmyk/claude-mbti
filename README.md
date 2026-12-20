# MBTI 테스트

12개 질문에 답하면 3분 안에 16가지 성격 유형 중 나와 가까운 유형을 알려 주는 모바일 우선 웹사이트다. 결과를 1080×1350 카드 이미지로 저장하거나 링크로 친구에게 공유할 수 있고, 지금까지 참여한 사람들 중 내 유형이 몇 %인지 볼 수 있다. 로그인, 광고, 개인정보 입력은 없다.

> 공식 MBTI® 검사가 아닌, 재미로 보는 비공식 테스트다. MBTI®와 Myers-Briggs®는 각 권리자의 등록 상표이며, 이 사이트는 권리자와 관련이 없다.

- 테스트 배포: https://jh49369-cmyk.github.io/claude-mbti/
- 기획서(PRD v1.3): [docs/prd.md](docs/prd.md)
- 개발 가이드(코드 규칙, 의존 방향, 테스트 기준): [CLAUDE.md](CLAUDE.md)

## 주요 기능

| 기능          | 설명                                                                                                                                                    |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 12문항 테스트 | 5점 척도(매우 그렇다 ~ 전혀 아니다)로 답한다. 진행 막대, 이전 질문으로 돌아가 답 바꾸기, PC에서는 숫자 키 1~5                                           |
| 이어 하기     | 진행을 이 기기에 7일 동안 저장한다. 중간에 나갔다 오면 이어 할지 묻는다                                                                                 |
| 결과 페이지   | 유형마다 별칭, 한 줄 요약, 특징, 강점, 조심하면 좋은 점, 추천 직업과 네 축의 성향 막대                                                                  |
| 결과 카드     | 1080×1350 PNG. 다운로드가 막힌 인앱 브라우저(카카오톡·인스타그램)에서는 공유 시트, 길게 눌러 저장 순으로 내려간다                                       |
| 링크 공유     | 기기 공유 시트 → 클립보드 복사 → 직접 복사 순으로, 되는 방법을 기능 검사로 고른다                                                                       |
| 보기 방식     | 같은 결과 주소라도 내 결과 / 친구 결과 / 둘러보기로 다르게 보여 준다. 내 결과에는 저장·공유 버튼이, 친구 결과와 둘러보기에는 [나도 테스트하기]가 나온다 |
| 통계          | 익명 참여자 기준 16유형 분포. 30명 이상 모이면 공개한다                                                                                                 |
| 링크 미리보기 | 시작 화면과 16유형마다 1200×630 미리보기 이미지                                                                                                         |
| 안내          | 서비스 소개, 비공식 고지, 개인정보 처리방침                                                                                                             |

### 화면과 주소

| 주소             | 화면                                                     |
| ---------------- | -------------------------------------------------------- |
| `/`              | 시작                                                     |
| `/test`          | 질문 12개, 분석 중                                       |
| `/result/[유형]` | 결과. 예: `/result/ENFP?s=4,-2,-5,-1` (`s`는 네 축 점수) |
| `/stats`         | 통계                                                     |
| `/about`         | 안내                                                     |

```mermaid
flowchart LR
  A["시작 /"] --> B["질문 /test"]
  B --> C[분석 중]
  C --> D["결과 /result/유형?s=…"]
  D -->|기록·통계| E[(Supabase)]
  D -->|링크 공유| F[친구가 결과 주소로 들어옴]
  F -->|나도 테스트하기| A
```

## 판정 방식

- 문항은 네 축(EI, SN, TF, JP)마다 3개씩이다. 답은 +2(매우 그렇다)부터 −2(전혀 아니다)까지 점수가 된다.
- 축 점수는 −6~+6이고, 앞 글자(E·S·T·J) 쪽으로 기운 정도를 뜻한다. +1 이상이면 앞 글자, 0 이하면 뒤 글자다. 그래서 동점은 뒤 글자(I·N·F·P)로 간다.
- 성향 막대의 비율은 `50 + |점수| × 50 ÷ 6`을 반올림한 값(50·58·67·75·83·92·100%)이다.
- 결과 주소의 `s`에 네 축 점수를 담는다. 공유 링크를 받은 친구도 같은 성향 막대를 본다. 형식이 깨졌거나 유형과 맞지 않는 `s`는 오류 없이 무시하고 둘러보기 방식으로 보여 준다.
- 판정 코드는 `lib/scoring.ts` 하나를 브라우저와 서버가 같이 쓴다. 서버는 브라우저가 보낸 유형을 믿지 않고 답 12개로 다시 계산한다.

## 기술 스택

| 영역       | 사용                                                       |
| ---------- | ---------------------------------------------------------- |
| 런타임     | Node.js 26 (`.nvmrc`)                                      |
| 프레임워크 | Next.js 16 (App Router), React 19, TypeScript (`strict`)   |
| 스타일     | Tailwind CSS 4. 디자인 토큰은 `app/globals.css`의 `@theme` |
| DB         | Supabase (PostgreSQL), `@supabase/supabase-js`             |
| 이미지     | `next/og` (서버), Canvas (GitHub Pages 정적 빌드)          |
| 글꼴       | Pretendard                                                 |
| 아이콘     | lucide-react                                               |
| 분석       | Google Analytics 4 (측정 ID가 있을 때만)                   |
| 테스트     | Vitest, Playwright                                         |
| 린트·포맷  | ESLint (Next.js 기본 설정), Prettier (한 줄 100자)         |

첫 로딩 JavaScript 예산(gzip 150KB) 때문에 상태 관리, 차트, 날짜, 검증 라이브러리는 쓰지 않는다. 막대는 CSS로 그리고, 상태는 React 상태와 localStorage로 다룬다.

## 시작하기

### 준비물

- Node.js 26 이상
- npm

### 설치와 실행

```bash
npm install
cp .env.example .env.local   # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev                  # http://localhost:3000
```

`.env.local`의 값은 비워 둬도 개발 서버가 동작한다. Supabase 값이 없으면 개발 서버는 메모리 저장소를 써서 결과 기록과 통계가 그대로 돌아가고, 서버를 끄면 기록이 사라진다. 통계는 30명 이상 쌓여야 보인다.

### 명령

| 명령                    | 하는 일                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | 개발 서버 (http://localhost:3000)                                |
| `npm run build`         | 콘텐츠 검사 후 프로덕션 빌드. 검사가 실패하면 빌드하지 않는다    |
| `npm run start`         | 빌드 결과 실행                                                   |
| `npm run lint`          | ESLint                                                           |
| `npm run test`          | Vitest 단위 테스트                                               |
| `npm run test:e2e`      | Playwright 화면 테스트                                           |
| `npm run check:content` | `content/*.json` 규칙 검사 (`tests/unit/content.test.ts`만 실행) |
| `npm run format`        | Prettier로 전체 정리                                             |

## 환경 변수

`.env.example`에 이름이 모두 있다. `.env.local`은 git에 넣지 않는다.

| 이름                                   | 쓰는 곳                | 설명                                                                             |
| -------------------------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| `SUPABASE_URL`                         | 서버                   | Supabase 프로젝트 주소                                                           |
| `SUPABASE_SERVICE_ROLE_KEY`            | 서버만                 | service role 키. 브라우저로 나가면 안 되므로 절대 `NEXT_PUBLIC_`을 붙이지 않는다 |
| `NEXT_PUBLIC_SITE_URL`                 | 공유 링크, 미리보기    | 사이트의 절대 주소. 개발은 `http://localhost:3000`                               |
| `NEXT_PUBLIC_GA_ID`                    | GA4                    | 비워 두면 분석 이벤트를 보내지 않는다                                            |
| `NEXT_PUBLIC_STATIC_SITE`              | GitHub Pages 정적 빌드 | `"1"`이면 정적 빌드. 배포 워크플로만 켠다                                        |
| `NEXT_PUBLIC_BASE_PATH`                | GitHub Pages 정적 빌드 | 사이트가 놓이는 하위 경로 (`/claude-mbti`). 워크플로가 넣는다                    |
| `NEXT_PUBLIC_SUPABASE_URL`             | GitHub Pages 정적 빌드 | 테스트용 Supabase 프로젝트 주소                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | GitHub Pages 정적 빌드 | 테스트용 프로젝트의 공개(publishable) 키. service role 키를 넣으면 안 된다       |

Supabase 값이 없을 때 운영 서버(`next start`, 배포)는 기록·통계 API가 503을 돌려주고, 화면은 "통계를 불러오지 못했어요" 상태로 동작한다. 결과 화면은 기록·통계가 실패해도 항상 정상으로 나온다.

## 데이터베이스 (Supabase)

1. 개발용 Supabase 프로젝트를 만든다. 개발·테스트에 운영 DB를 쓰지 않는다. 시험 결과가 실제 통계에 섞이면 되돌릴 방법이 없다.
2. `supabase/migrations/`의 SQL을 SQL Editor에서 실행한다. `test_results` 테이블과 `record_result`(기록), `type_counts`(유형별 인원) 함수가 생긴다.
3. 프로젝트 주소와 service role 키를 `.env.local`의 `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`에 넣고 개발 서버를 다시 켠다.

데이터 원칙:

- 기기(브라우저의 무작위 익명 ID)마다 한 행이다. 다시 하면 결과를 덮어쓰고 응시 횟수를 올린다.
- 테이블에 RLS를 켜고 공개 권한을 주지 않는다. 서버만 service role 키로 두 함수를 부른다.
- IP 주소, 이름, 이메일을 저장하지 않는다. 익명 ID도 분석 도구로 보내지 않는다.
- 스키마는 `supabase/migrations/`에 SQL 파일을 더해서만 바꾼다.

## API

서버 API는 세 개다. 실패하면 `{ "error": "코드" }`와 HTTP 상태를 돌려준다.

| 메서드 | 경로           | 하는 일                                                                 | 응답                                                                   |
| ------ | -------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| POST   | `/api/results` | 결과 기록. 본문 `{ anonId, answers: "125341…"(12자, 각 1~5), version }` | 200 `{ type, s }` / 400 형식 오류 / 409 문항 버전 불일치 / 503 DB 없음 |
| GET    | `/api/stats`   | 유형 분포                                                               | 200 `{ total, byType, byAxis, updatedAt }`, 5분 캐시 / 503             |
| GET    | `/api/card`    | 결과 카드 PNG. `?type=ENFP&s=4,-2,-5,-1`                                | 200 `image/png` 1080×1350, 1년 캐시 / 400 잘못된 값                    |

## 배포

### GitHub Pages 테스트 배포

운영 배포 전에 실제 주소에서 써 보기 위한 배포다. 이 저장소의 `main`에 push하면 `.github/workflows/deploy-pages.yml`이 정적 사이트로 빌드해 GitHub Pages에 올린다. 정적 빌드에는 서버가 없으므로 워크플로가 빌드 전에 `app/api`를 지우고, 서버가 하던 일을 브라우저가 한다.

| 기능             | 일반 서버 (Vercel 예정)               | GitHub Pages 정적 빌드                                                       |
| ---------------- | ------------------------------------- | ---------------------------------------------------------------------------- |
| 질문, 결과, 공유 | 같음                                  | 같음. 주소 앞에 `/claude-mbti`, 끝에 `/`가 붙는다                            |
| 결과 카드        | 서버가 `next/og`로 그림 (`/api/card`) | 브라우저가 Canvas로 그림 (`client/card-canvas.ts`). 모양은 같다              |
| 결과 기록·통계   | 서버 API → service role 키            | 브라우저가 공개 키로 Supabase 함수를 직접 부른다 (`client/supabase-rest.ts`) |
| 통계 캐시        | 5분                                   | 없음                                                                         |

어느 쪽으로 동작할지는 `lib/site.ts`의 `STATIC_SITE` 한 곳에서만 가른다.

통계를 켜려면:

1. 테스트용 Supabase 프로젝트를 따로 만들고 `supabase/migrations/`를 적용한다.
2. 같은 프로젝트에 `supabase/pages-test/anon-access.sql`을 실행한다. 공개 키로 두 함수를 부를 수 있게 여는 SQL이라, 누구나 가짜 결과를 넣을 수 있게 된다. **운영 DB에는 절대 실행하지 않는다.**
3. 저장소 Settings → Secrets and variables → Actions → Variables에 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`를 넣고 워크플로를 다시 돌린다.

값이 없으면 통계 자리에 "통계를 불러오지 못했어요"가 나오고, 나머지 기능은 그대로 동작한다.

로컬에서 정적 빌드를 재현하려면 `app/api`를 잠시 빼고 빌드한다. 결과는 `out/`에 생긴다.

```bash
mv app/api ../mbti-api-backup
MSYS_NO_PATHCONV=1 NEXT_PUBLIC_STATIC_SITE=1 NEXT_PUBLIC_BASE_PATH=/claude-mbti npm run build
mv ../mbti-api-backup app/api   # 빌드가 실패해도 꼭 되돌린다
```

`MSYS_NO_PATHCONV=1`은 Windows의 Git Bash가 `/claude-mbti`를 Windows 경로로 바꾸지 않게 한다. 다른 셸에서는 없어도 된다.

### 운영 배포 (예정)

Vercel에 배포할 예정이다. 운영 환경 변수(운영 Supabase 키 등)는 Vercel 설정에만 두고, 저장소나 개발 환경에는 두지 않는다.

## 폴더 구조

```
├── app/                 화면(주소)과 API (Next.js App Router)
│   ├── (site)/          상단 바가 있는 화면: 시작, 결과, 통계, 안내 (괄호 폴더는 주소에 안 나온다)
│   ├── test/            질문 12개, 분석 중 (상단 바 없음)
│   └── api/             결과 기록, 통계, 결과 카드 PNG
├── components/          화면 조각 (TestRunner, ScaleButtons, AxisBars, StatsView, Dialog …)
├── lib/                 순수 함수: 판정, s 값, 통계 계산, 입력 검사, 서비스 설정값
├── client/              브라우저 전용: 진행 저장, 공유, 분석, API 호출, 정적 빌드용 카드·Supabase
├── server/              서버 전용: Supabase 클라이언트, 저장소 선택, 집계, 카드·미리보기 이미지
├── content/             문항(questions.json), 척도(scale.json), 16유형 설명(types.json)
├── supabase/
│   ├── migrations/      DB 스키마 SQL
│   └── pages-test/      테스트용 DB에만 쓰는 공개 키 권한 SQL
├── tests/
│   ├── unit/            Vitest
│   └── e2e/             Playwright
├── .github/workflows/   GitHub Pages 배포
└── docs/prd.md          기획서
```

의존은 한 방향이다. `app` → `components` → `lib`·`client`, 그리고 `app`의 서버 코드와 API → `server` → `lib`. `lib/`는 React, Next, 브라우저, DB를 쓰지 않아서 브라우저와 서버가 같은 코드를 쓰고 Vitest로 바로 검사할 수 있다. `server/` 파일은 `import "server-only"`로 시작해, 브라우저 코드가 실수로 가져다 쓰면 빌드가 실패한다.

## 테스트

```bash
npm run test                       # 단위 테스트
npx playwright install chromium    # 화면 테스트를 처음 돌리기 전에 한 번
npm run test:e2e                   # 화면 테스트
```

- **Vitest**: 판정(축마다 응답 조합 125가지 전수, 시드를 고정한 무작위 응답 10,000개, 동점 처리, 16유형이 모두 나오는지), `s` 값 읽기·검증, 통계 비율·순위·30명 기준, API 입력 검사, 콘텐츠 규칙.
- **Playwright**: 모바일(375×667)과 PC(1280×800)에서 시작부터 결과까지, 이어 하기, 이전 질문, 친구 결과, 통계 화면, 404, 기록·통계 실패 상태. 포트 3100의 개발 서버를 띄우고(이미 떠 있으면 그대로 씀), API는 가짜 응답을 줘서 DB 없이 돈다.

## 콘텐츠 고치기

문항과 유형 설명은 코드가 아니라 `content/`의 JSON에 있다.

| 파일             | 내용                                                | 주요 규칙 (PRD 7.1)                                          |
| ---------------- | --------------------------------------------------- | ------------------------------------------------------------ |
| `questions.json` | 문항 12개                                           | 축마다 3개(앞 글자 키 2개, 뒤 글자 키 1개), 진술문 40자 이하 |
| `scale.json`     | 5점 척도의 값, 문구, 점수                           | 척도 값과 점수는 이 파일에서만 읽는다                        |
| `types.json`     | 16유형의 별칭, 요약, 키워드, 특징, 강점, 약점, 직업 | 별칭 10자 이하, 요약 40자 이하, 항목마다 개수와 글자 수 제한 |

- `npm run check:content`가 규칙을 검사하고, `npm run build`는 이 검사를 먼저 돌려 실패하면 멈춘다.
- 문항을 고치면 `questions.json`의 `version`을 올린다. 이전 버전으로 저장된 진행 기록은 버려지고, 이전 버전 답으로 보낸 기록 요청은 409를 받는다.
- 문항과 설명은 직접 쓴다. 공식 검사의 문항이나 다른 성격 유형 사이트의 별칭·설명을 옮기지 않는다.
- 서비스 이름 "MBTI 테스트"와 비공식 고지 문구는 `lib/site.ts`에만 있다. 이름을 바꿀 때는 이 파일만 고친다.

## 접근성과 성능

- 375×667 화면을 기준으로 만들고, 최소 너비 320px에서도 가로 스크롤이 생기지 않는다.
- 누를 수 있는 곳은 44×44px 이상이고, 키보드만으로 모든 기능을 쓸 수 있다 (질문은 1~5 키, 대화상자는 ESC).
- 성향 막대와 통계 막대는 색만이 아니라 비율 숫자를 글자로도 보여 준다.
- `prefers-reduced-motion`을 켜면 애니메이션이 꺼지거나 짧은 페이드로 바뀐다.
- 결과 페이지 16장은 빌드 때 정적으로 만들고, 통계처럼 바뀌는 값만 브라우저에서 불러온다. 늦게 오는 값은 자리를 미리 잡아 화면이 밀리지 않게 한다.

## 진행 상황

- [x] P0: 테스트, 결과, 카드 저장, 공유, 익명 기록, 통계, 링크 미리보기, 안내, 사용 분석 (F-01~F-17)
- [x] GitHub Pages 테스트 배포
- [ ] 정식 출시 준비: 유형 설명 검토, 실제 DB로 기록·통계 확인, 운영 배포, 실제 기기 확인(카카오톡·인스타그램 인앱, iOS Safari)
- [ ] P1: 유형 모아보기, 잘 맞는 유형, 기록 남용 방지 (F-19~F-21)
- [ ] P2 (정식 출시 이후 검토): 다크 모드, 스토리 규격 이미지, 영어 (F-22~F-24)

## 알려진 한계

- GitHub Pages 정적 빌드에서는 페이지 미리 불러오기 일부가 404를 낸다. 이 Next.js(16.5) 정적 내보내기가 조각 파일 이름을 브라우저 요청과 다르게 쓰기 때문이다. 미리 불러오기만 실패하고 페이지 이동은 된다.
- 테스트 배포는 공개 키로 기록 함수를 열어 두므로 통계에 가짜 결과가 섞일 수 있다. 그래서 테스트용 DB만 쓴다.
- 결과 기록 API에 아직 요청 제한이 없다. 같은 기기에서 다시 하면 덮어써서 통계가 부풀지 않지만, 익명 ID를 바꿔 가며 보내는 요청은 막지 못한다 (P1의 F-21에서 다룬다).

## 글꼴과 콘텐츠

- 글꼴 [Pretendard](https://github.com/orioncactus/pretendard)는 SIL Open Font License 1.1을 따른다.
- 문항, 유형 별칭과 설명은 이 프로젝트에서 직접 썼다.
- MBTI®와 Myers-Briggs®는 각 권리자의 등록 상표이며, 이 프로젝트는 권리자와 관련이 없다.
