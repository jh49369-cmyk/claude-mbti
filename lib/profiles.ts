/** 16유형 결과 콘텐츠 (PRD F-07, 7.1). 결과 페이지(서버)와 이미지 렌더러가 읽는다. */
import typesJson from "@/content/types.json";
import type { Group, TypeCode } from "@/lib/types";

export type TypeProfile = {
  code: TypeCode;
  alias: string;
  group: Group;
  summary: string;
  keywords: string[];
  traits: string[];
  strengths: string[];
  weaknesses: string[];
  careers: string[];
};

export const TYPE_PROFILES: readonly TypeProfile[] = typesJson.types as TypeProfile[];

export function getTypeProfile(code: TypeCode): TypeProfile {
  const profile = TYPE_PROFILES.find((p) => p.code === code);
  if (!profile) throw new Error(`유형 콘텐츠가 없습니다: ${code}`);
  return profile;
}
