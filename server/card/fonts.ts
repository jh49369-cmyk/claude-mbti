import "server-only";
/**
 * 카드·미리보기 이미지용 Pretendard 글꼴 (PRD 5.4). 이미지 렌더러는 woff2를 읽지 못해 woff를 쓴다.
 * 배포 묶음 포함 설정은 next.config.ts의 outputFileTracingIncludes에 있다.
 */
import { readFile } from "node:fs/promises";
import { join } from "node:path";

const FONT_DIR = join(process.cwd(), "node_modules/pretendard/dist/web/static/woff");

const FILES = [
  ["Pretendard-Regular.woff", 400],
  ["Pretendard-Bold.woff", 700],
  ["Pretendard-ExtraBold.woff", 800],
] as const;

export type CardFont = { name: string; data: Buffer; weight: 400 | 700 | 800; style: "normal" };

let fonts: Promise<CardFont[]> | null = null;

/** 한 번 읽은 글꼴을 계속 쓴다 (같은 Buffer를 넘겨야 렌더러도 파싱 결과를 다시 쓴다) */
export function loadCardFonts(): Promise<CardFont[]> {
  fonts ??= Promise.all(
    FILES.map(async ([file, weight]) => ({
      name: "Pretendard",
      data: await readFile(join(FONT_DIR, file)),
      weight,
      style: "normal" as const,
    })),
  );
  return fonts;
}
