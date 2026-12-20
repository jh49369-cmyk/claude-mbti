import type { NextConfig } from "next";

/**
 * 결과 카드(/api/card)를 그릴 때 읽는 글꼴 (server/card/fonts.ts). 배포 묶음에 꼭 들어가게 한다.
 * 링크 미리보기 이미지는 빌드 때 미리 만들어지므로 여기에 넣지 않아도 된다.
 */
const CARD_FONTS = [
  "./node_modules/pretendard/dist/web/static/woff/Pretendard-{Regular,Bold,ExtraBold}.woff",
];

/**
 * GitHub Pages 테스트 배포용 정적 빌드 (.github/workflows/deploy-pages.yml).
 * 서버가 없으므로 out/ 폴더에 HTML 파일로 내보내고, 사이트가 /claude-mbti 아래에 놓이므로 basePath를 준다.
 * app/api는 정적 빌드가 지원하지 않아 워크플로가 빌드 전에 지운다. lib/site.ts의 STATIC_SITE와 같은 조건이다.
 */
const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";
const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false, // 개발 화면 왼쪽 아래 배지가 푸터 링크를 가리지 않게
  // next dev가 AGENTS.md를 만들지 않게 한다 (개발 가이드는 CLAUDE.md)
  agentRules: false,
  experimental: { agentUpgrade: false },
  outputFileTracingIncludes: {
    "/api/card": CARD_FONTS,
  },
  // trailingSlash: 페이지를 about/index.html 모양으로 내보낸다. Pages에서 about.html과 about/ 폴더가
  // 함께 있으면 /about 요청이 폴더로 가서 404가 날 수 있기 때문이다 (lib/site.ts의 PAGE_SUFFIX와 짝)
  // 알려진 문제: 이 Next.js(16.5) 정적 내보내기는 미리 불러오기 조각 파일을 폴더 모양으로 쓰는데
  // 브라우저는 점으로 이은 이름으로 요청해서 404가 난다. 미리 불러오기만 실패하고 페이지 이동은 된다.
  ...(STATIC_SITE
    ? { output: "export" as const, basePath: BASE_PATH || undefined, trailingSlash: true }
    : {}),
};

export default nextConfig;
