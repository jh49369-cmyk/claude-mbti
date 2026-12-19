import type { NextConfig } from "next";

/**
 * 결과 카드(/api/card)를 그릴 때 읽는 글꼴 (server/card/fonts.ts). 배포 묶음에 꼭 들어가게 한다.
 * 링크 미리보기 이미지는 빌드 때 미리 만들어지므로 여기에 넣지 않아도 된다.
 */
const CARD_FONTS = [
  "./node_modules/pretendard/dist/web/static/woff/Pretendard-{Regular,Bold,ExtraBold}.woff",
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  devIndicators: false, // 개발 화면 왼쪽 아래 배지가 푸터 링크를 가리지 않게
  // next dev가 AGENTS.md를 만들지 않게 한다 (개발 가이드는 CLAUDE.md)
  agentRules: false,
  experimental: { agentUpgrade: false },
  outputFileTracingIncludes: {
    "/api/card": CARD_FONTS,
  },
};

export default nextConfig;
