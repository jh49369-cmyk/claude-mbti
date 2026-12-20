/** 시작 화면(과 그 밖의 페이지) 링크 미리보기 이미지 1200×630 (PRD F-15) */
import { OG_SIZE } from "@/lib/constants";
import { SITE_NAME } from "@/lib/site";
import { renderSiteOg } from "@/server/card/images";

export const alt = `${SITE_NAME}: 12개 질문으로 알아보는 내 성격 유형`;
export const size = OG_SIZE;
export const contentType = "image/png";
// 빌드 때 한 번 만든다. GitHub Pages 정적 빌드(output: export)는 이 표시가 있어야 한다
export const dynamic = "force-static";

export default async function Image() {
  return renderSiteOg();
}
