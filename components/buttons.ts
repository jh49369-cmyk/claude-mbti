/** 버튼 모양 (PRD 5.7 버튼): 주 버튼은 주 색 바탕·흰 글자, 보조 버튼은 흰 바탕·선 색 테두리. 글자 16px 700. */

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-btn px-5 text-base font-bold transition active:scale-98 disabled:cursor-not-allowed disabled:opacity-70 disabled:active:scale-100";

const VARIANT = {
  primary: "bg-primary text-surface hover:brightness-90",
  secondary: "border border-line bg-surface text-ink hover:border-primary",
} as const;

/** lg: 56px(시작 화면), md: 52px(하단 바·그 밖) */
export function buttonClass(variant: keyof typeof VARIANT, size: "lg" | "md" = "md"): string {
  return `${BASE} ${VARIANT[variant]} ${size === "lg" ? "h-14" : "h-13"}`;
}

export const TEXT_LINK =
  "inline-flex min-h-11 items-center gap-1 font-medium text-primary underline-offset-4 hover:underline";
