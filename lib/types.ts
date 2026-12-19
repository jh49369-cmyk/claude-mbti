/** 프로젝트 전체가 함께 쓰는 타입과 값 목록 (PRD 7.1, F-06). */

export const AXES = ["EI", "SN", "TF", "JP"] as const;
export type Axis = (typeof AXES)[number];

export const LETTERS = ["E", "I", "S", "N", "T", "F", "J", "P"] as const;
export type Letter = (typeof LETTERS)[number];

export const TYPE_CODES = [
  "INTJ",
  "INTP",
  "ENTJ",
  "ENTP",
  "INFJ",
  "INFP",
  "ENFJ",
  "ENFP",
  "ISTJ",
  "ISFJ",
  "ESTJ",
  "ESFJ",
  "ISTP",
  "ISFP",
  "ESTP",
  "ESFP",
] as const;
export type TypeCode = (typeof TYPE_CODES)[number];

export const GROUPS = ["NT", "NF", "SJ", "SP"] as const;
export type Group = (typeof GROUPS)[number];

/** 척도 값. 화면 위에서부터의 순서이자 PC 단축키 번호다 (1 = 매우 그렇다). */
export type AnswerValue = 1 | 2 | 3 | 4 | 5;

/** 축 점수 네 개(EI, SN, TF, JP 순서). 양수는 앞 글자(E·S·T·J), 음수는 뒤 글자 쪽이다. */
export type Scores = readonly [number, number, number, number];

export function isTypeCode(value: string): value is TypeCode {
  return (TYPE_CODES as readonly string[]).includes(value);
}

export function isAnswerValue(value: unknown): value is AnswerValue {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}
