/**
 * 문항과 척도 (PRD 7.1). 질문 화면(브라우저)과 서버가 같이 읽는다.
 * 유형 설명은 크기가 커서 lib/profiles.ts에 따로 둔다 (질문 화면 번들에 들어가지 않게).
 * 길이·개수·키 규칙은 tests/unit/content.test.ts(npm run check:content)가 검사한다.
 */
import questionsJson from "@/content/questions.json";
import scaleJson from "@/content/scale.json";
import type { AnswerValue, Axis, Letter } from "@/lib/types";

export type Question = {
  id: string;
  order: number;
  axis: Axis;
  keyed: Letter;
  statement: string;
};

export type ScaleOption = {
  value: AnswerValue;
  label: string;
  points: number;
};

/** 문항을 고치면 올린다. 옛 버전의 진행 기록은 버리고 API는 409를 돌려준다 (F-05). */
export const QUESTION_VERSION: number = questionsJson.version;

export const QUESTIONS: readonly Question[] = (questionsJson.questions as Question[])
  .slice()
  .sort((a, b) => a.order - b.order);

export const SCALE: readonly ScaleOption[] = scaleJson.options as ScaleOption[];
