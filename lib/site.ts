/**
 * 서비스 이름, 고지 문구, 주소. 이름을 바꿀 때는 이 파일만 고친다 (PRD 1.1, 8.3 위험 요소 1).
 * 비공식 고지는 시작 화면, 결과 페이지, 푸터에서 빠지면 안 된다.
 */
import type { TypeCode } from "@/lib/types";

export const SITE_NAME = "MBTI 테스트";
export const SITE_TAGLINE = "12개의 질문, 3분이면 충분해요";
export const SITE_DESCRIPTION =
  "12개 질문에 답하면 16가지 성격 유형 중 나와 가까운 유형을 알려 드려요. 결과를 카드 이미지로 저장하고 친구와 비교해 보세요.";

/** 비공식 고지. 문장은 PRD 5.3의 화면별 문구 그대로다 */
export const DISCLAIMER = {
  start: "공식 검사가 아닌 비공식 테스트예요",
  result: "공식 MBTI® 검사가 아닌, 재미로 보는 테스트예요.",
  footer: "재미로 보는 비공식 성격 유형 테스트예요.",
} as const;
export const TRADEMARK_NOTICE =
  "MBTI®와 Myers-Briggs®는 각 권리자의 등록 상표이며, 이 사이트는 권리자와 관련이 없어요.";

/** 운영자 문의처. 출시 전에 채운다 (PRD F-16). 비어 있으면 안내 페이지에서 문의 항목을 숨긴다. */
export const CONTACT_EMAIL = "";

/** 링크 미리보기 공통 값. 하위 페이지가 openGraph를 덮어쓸 때도 함께 넣는다 */
export const OG_BASE = { siteName: SITE_NAME, locale: "ko_KR", type: "website" } as const;

/**
 * GitHub Pages 테스트 배포용 정적 빌드인지 (.github/workflows/deploy-pages.yml이 "1"로 켠다).
 * 켜지면 서버 API 대신 브라우저가 카드를 그리고 Supabase를 직접 부른다. 평소 빌드(Vercel)는 꺼져 있다.
 */
export const STATIC_SITE = process.env.NEXT_PUBLIC_STATIC_SITE === "1";

/** 사이트가 놓인 하위 경로 (Pages는 "/claude-mbti", 평소는 ""). next.config.ts의 basePath와 같은 값 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? "").replace(/\/+$/, "");

/** 공유 링크와 미리보기 이미지에 쓰는 절대 주소. 하위 경로까지 포함한다 (끝의 / 없음) */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

/** 정적 빌드는 페이지를 폴더/index.html로 내보내므로(next.config.ts trailingSlash) 주소 끝에 /를 붙인다 */
const PAGE_SUFFIX = STATIC_SITE ? "/" : "";

export function resultPath(type: TypeCode, s?: string | null): string {
  const path = `/result/${type}${PAGE_SUFFIX}`;
  return s ? `${path}?s=${s}` : path;
}

/** 서버가 그리는 카드 주소. 정적 빌드에는 이 API가 없어서 client/card-image.ts가 브라우저에서 그린다 */
export function cardImagePath(type: TypeCode, s?: string | null): string {
  return s ? `/api/card?type=${type}&s=${s}` : `/api/card?type=${type}`;
}
