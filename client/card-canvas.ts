/**
 * 결과 카드 1080×1350을 브라우저 Canvas로 그린다 (PRD F-09, 5.4). GitHub Pages 정적 빌드에서만 쓴다.
 * 모양은 server/card/images.tsx의 renderCard와 같아야 한다. 한쪽을 고치면 다른 쪽도 함께 고친다.
 * 글꼴은 페이지가 이미 쓰는 Pretendard Variable 웹 글꼴이다. client/card-image.ts가 필요할 때만 불러온다.
 */
import { CARD_SIZE } from "@/lib/constants";
import { AXIS_LETTERS, GROUP_HEX, LETTER_LABEL, PALETTE, groupOf } from "@/lib/groups";
import { getTypeProfile } from "@/lib/profiles";
import { parseScoreParam } from "@/lib/score-param";
import { MAX_AXIS_SCORE, dominantPercent } from "@/lib/scoring";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { AXES, type Axis, type TypeCode } from "@/lib/types";

const FONT_FAMILY = '"Pretendard Variable", sans-serif';
/** 이미지 렌더러가 줄 높이를 정하지 않은 글자에 주는 높이와 비슷하게 맞춘 값 (글자 크기의 배수) */
const LINE = 1.2;

type Weight = 400 | 700 | 800;
type Align = "left" | "center" | "right";
type Ctx = CanvasRenderingContext2D;

function setFont(ctx: Ctx, weight: Weight, size: number): void {
  ctx.font = `${weight} ${size}px ${FONT_FAMILY}`;
}

/** 줄 상자의 세로 가운데(centerY)에 글자를 그린다 */
function drawText(
  ctx: Ctx,
  text: string,
  x: number,
  centerY: number,
  style: { weight: Weight; size: number; color: string; align: Align },
): void {
  setFont(ctx, style.weight, style.size);
  ctx.fillStyle = style.color;
  ctx.textAlign = style.align;
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, centerY);
}

function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** 띄어쓰기 단위로 줄을 나눈다 (한국어 문장이 낱자 중간에서 끊기지 않게) */
function wrapLines(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** 웹 글꼴은 글자 범위마다 나눠 받으므로, 카드에 쓰는 글자가 든 조각을 먼저 받아 둔다 */
async function loadFonts(text: string): Promise<void> {
  try {
    await document.fonts.load(`400 40px "Pretendard Variable"`, text);
  } catch {
    // 글꼴을 못 받아도 기본 글꼴로 그린다
  }
}

/** renderCard의 AxisRow. 왼쪽 글자 140, 막대, 오른쪽 글자 140, 비율 160 */
function drawAxisRow(
  ctx: Ctx,
  axis: Axis,
  score: number,
  color: string,
  left: number,
  right: number,
  centerY: number,
): void {
  const LABEL_W = 140;
  const PERCENT_W = 160;
  const BAR_H = 24;
  const DIVIDER_W = 4;
  const [first, second] = AXIS_LETTERS[axis];
  const tie = score === 0;
  const firstWins = score >= 1;
  const secondWins = !firstWins && !tie;
  const winner = firstWins ? first : second;

  drawText(ctx, `${LETTER_LABEL[first]} ${first}`, left, centerY, {
    weight: firstWins ? 800 : 400,
    size: 30,
    color: firstWins ? color : PALETTE.sub,
    align: "left",
  });

  const barX = left + LABEL_W;
  const barW = right - left - LABEL_W * 2 - PERCENT_W;
  const barY = centerY - BAR_H / 2;
  const half = (barW - DIVIDER_W) / 2;
  const fillW = (Math.abs(score) / MAX_AXIS_SCORE) * half;
  ctx.save();
  roundRectPath(ctx, barX, barY, barW, BAR_H, BAR_H / 2);
  ctx.clip();
  ctx.fillStyle = PALETTE.track;
  ctx.fillRect(barX, barY, barW, BAR_H);
  ctx.fillStyle = color;
  if (firstWins) ctx.fillRect(barX + half - fillW, barY, fillW, BAR_H);
  if (secondWins) ctx.fillRect(barX + half + DIVIDER_W, barY, fillW, BAR_H);
  ctx.fillStyle = PALETTE.surface;
  ctx.fillRect(barX + half, barY, DIVIDER_W, BAR_H);
  ctx.restore();

  drawText(ctx, `${second} ${LETTER_LABEL[second]}`, barX + barW + LABEL_W, centerY, {
    weight: secondWins ? 800 : 400,
    size: 30,
    color: secondWins ? color : PALETTE.sub,
    align: "right",
  });
  drawText(
    ctx,
    tie ? "반반" : `${LETTER_LABEL[winner]} ${dominantPercent(score)}%`,
    right,
    centerY,
    { weight: 700, size: 30, color: PALETTE.ink, align: "right" },
  );
}

/** 결과 카드 PNG. s가 없거나 틀리면(둘러보기) 성향 막대를 뺀다 */
export async function drawCard(type: TypeCode, s: string | null): Promise<Blob> {
  const scores = s ? parseScoreParam(s, type) : null;
  const profile = getTypeProfile(type);
  const { strong, soft } = GROUP_HEX[groupOf(type)];
  const host = new URL(siteUrl()).host;
  const { width: W, height: H } = CARD_SIZE;

  const header = `${SITE_NAME} · 나의 성격 유형`;
  const footerLeft = "나도 해 보기 →";
  const keywords = profile.keywords.map((keyword) => `#${keyword}`);
  const axisText = AXES.flatMap((axis) => AXIS_LETTERS[axis].map((l) => LETTER_LABEL[l]));
  await loadFonts(
    [header, type, profile.alias, profile.summary, ...keywords, ...axisText, footerLeft, host]
      .join("")
      .concat("반%0123456789EISNTFJP"),
  );

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas를 쓸 수 없어요");

  // 바깥: 여백 64, 머리말 → 36 → 흰 판 → 32 → 꼬리말
  const PAD = 64;
  const panelTop = PAD + 32 * LINE + 36;
  const footerTop = H - PAD - 34 * LINE;
  const panelBottom = footerTop - 32;
  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, W, H);
  drawText(ctx, header, PAD, PAD + (32 * LINE) / 2, {
    weight: 700,
    size: 32,
    color: PALETTE.sub,
    align: "left",
  });
  roundRectPath(ctx, PAD, panelTop, W - PAD * 2, panelBottom - panelTop, 48);
  ctx.fillStyle = PALETTE.surface;
  ctx.fill();

  // 흰 판 안쪽: 위 72, 양옆 64, 아래 56
  const left = PAD + 64;
  const right = W - PAD - 64;
  const centerX = W / 2;
  let y = panelTop + 72;

  ctx.letterSpacing = "8px";
  drawText(ctx, type, centerX, y + 110, { weight: 800, size: 220, color: strong, align: "center" });
  ctx.letterSpacing = "0px";
  y += 220 + 28;

  drawText(ctx, profile.alias, centerX, y + (72 * LINE) / 2, {
    weight: 700,
    size: 72,
    color: PALETTE.ink,
    align: "center",
  });
  y += 72 * LINE + 20;

  setFont(ctx, 400, 40);
  const summaryLines = wrapLines(ctx, profile.summary, 820);
  summaryLines.forEach((line, i) => {
    drawText(ctx, line, centerX, y + 28 + i * 56, {
      weight: 400,
      size: 40,
      color: PALETTE.sub,
      align: "center",
    });
  });
  y += summaryLines.length * 56;

  if (scores) {
    y += 56;
    const ROW_H = 30 * LINE;
    AXES.forEach((axis, i) => {
      const centerY = y + ROW_H / 2 + i * (ROW_H + 26);
      drawAxisRow(ctx, axis, scores[i] ?? 0, strong, left, right, centerY);
    });
  }

  // 키워드는 흰 판 아래쪽에 붙는다
  const chipH = 32 * LINE + 24;
  const chipY = panelBottom - 56 - chipH;
  setFont(ctx, 700, 32);
  const chips = keywords.map((label) => ({ label, width: ctx.measureText(label).width + 56 }));
  const chipsWidth = chips.reduce((sum, chip) => sum + chip.width, 0) + 16 * (chips.length - 1);
  let chipX = centerX - chipsWidth / 2;
  for (const chip of chips) {
    roundRectPath(ctx, chipX, chipY, chip.width, chipH, chipH / 2);
    ctx.fillStyle = soft;
    ctx.fill();
    drawText(ctx, chip.label, chipX + chip.width / 2, chipY + chipH / 2, {
      weight: 700,
      size: 32,
      color: strong,
      align: "center",
    });
    chipX += chip.width + 16;
  }

  const footerY = footerTop + (34 * LINE) / 2;
  drawText(ctx, footerLeft, PAD, footerY, {
    weight: 700,
    size: 34,
    color: PALETTE.ink,
    align: "left",
  });
  drawText(ctx, host, W - PAD, footerY, {
    weight: 400,
    size: 34,
    color: PALETTE.ink,
    align: "right",
  });

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG로 바꾸지 못했어요"))),
      "image/png",
    );
  });
}
