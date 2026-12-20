/** 결과 페이지 링크 미리보기 이미지 1200×630 (PRD F-15) */
import { OG_SIZE } from "@/lib/constants";
import { TYPE_CODES, isTypeCode } from "@/lib/types";
import { renderTypeOg } from "@/server/card/images";

export const alt = "MBTI 테스트 결과 유형";
export const size = OG_SIZE;
export const contentType = "image/png";
// 빌드 때 16장을 만든다. GitHub Pages 정적 빌드(output: export)는 이 표시가 있어야 한다
export const dynamic = "force-static";

export function generateStaticParams() {
  return TYPE_CODES.map((type) => ({ type }));
}

export default async function Image({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!isTypeCode(type)) return new Response("Not found", { status: 404 });
  return renderTypeOg(type);
}
