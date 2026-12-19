/**
 * 유형 그룹(탐구파·공감파·안정파·즉흥파)과 색 (PRD 5.7, F-07).
 * PALETTE의 값은 app/globals.css의 @theme과 같아야 한다 (tests/unit/content.test.ts가 확인).
 * 화면은 @theme 토큰(Tailwind 클래스)을 쓰고, 이 HEX 값은 CSS를 쓸 수 없는 이미지 렌더러만 쓴다.
 */
import type { Axis, Group, Letter, TypeCode } from "@/lib/types";

export function groupOf(code: TypeCode): Group {
  if (code[1] === "N") return code[2] === "T" ? "NT" : "NF";
  return code[3] === "J" ? "SJ" : "SP";
}

export const GROUP_LABEL: Record<Group, string> = {
  NT: "탐구파",
  NF: "공감파",
  SJ: "안정파",
  SP: "즉흥파",
};

/** @theme의 --color-<이름> 과 같은 값 */
export const PALETTE = {
  bg: "#FAF8F5",
  surface: "#FFFFFF",
  ink: "#1E1F24",
  sub: "#5C5F6A",
  line: "#DDD8D0",
  track: "#E9E6E1",
  primary: "#4F46E5",
  "primary-soft": "#EEF0FF",
  success: "#1F8A4C",
  caution: "#B26A00",
  danger: "#D93025",
  nt: "#364FC7",
  "nt-soft": "#E7ECFF",
  nf: "#C2255C",
  "nf-soft": "#FFE8EF",
  sj: "#237032",
  "sj-soft": "#E6F4EA",
  sp: "#B8420B",
  "sp-soft": "#FFF0E5",
} as const;

export const GROUP_HEX: Record<Group, { strong: string; soft: string }> = {
  NT: { strong: PALETTE.nt, soft: PALETTE["nt-soft"] },
  NF: { strong: PALETTE.nf, soft: PALETTE["nf-soft"] },
  SJ: { strong: PALETTE.sj, soft: PALETTE["sj-soft"] },
  SP: { strong: PALETTE.sp, soft: PALETTE["sp-soft"] },
};

/** Tailwind는 소스에 그대로 적힌 클래스만 만들기 때문에 그룹마다 적어 둔다. */
export const GROUP_CLASS: Record<Group, { text: string; bg: string; soft: string }> = {
  NT: { text: "text-nt", bg: "bg-nt", soft: "bg-nt-soft" },
  NF: { text: "text-nf", bg: "bg-nf", soft: "bg-nf-soft" },
  SJ: { text: "text-sj", bg: "bg-sj", soft: "bg-sj-soft" },
  SP: { text: "text-sp", bg: "bg-sp", soft: "bg-sp-soft" },
};

/** 축 글자의 한국어 이름 (F-08) */
export const LETTER_LABEL: Record<Letter, string> = {
  E: "외향",
  I: "내향",
  S: "감각",
  N: "직관",
  T: "사고",
  F: "감정",
  J: "판단",
  P: "인식",
};

export const AXIS_LETTERS: Record<Axis, readonly [Letter, Letter]> = {
  EI: ["E", "I"],
  SN: ["S", "N"],
  TF: ["T", "F"],
  JP: ["J", "P"],
};
