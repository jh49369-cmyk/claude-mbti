/** S-01 시작 (PRD F-01): 375×667에서 스크롤 없이 시작 버튼이 보여야 한다. */
import { FanCards } from "@/components/DecoCards";
import { HomeActions, ParticipantCount } from "@/components/HomeActions";
import { QUESTION_COUNT } from "@/lib/constants";
import { DISCLAIMER } from "@/lib/site";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-140 flex-1 flex-col px-5 pt-4 pb-10 lg:pt-10">
      <FanCards />
      <h1 className="mt-8 text-h1 font-bold">
        {QUESTION_COUNT}개의 질문,
        <br />
        3분이면 충분해요
      </h1>
      <p className="mt-3 text-sub">
        나는 16가지 성격 유형 중
        <br />
        어디에 가까울까?
      </p>
      <p className="mt-2 text-caption text-sub">{DISCLAIMER.start}</p>

      <div className="mt-8">
        <HomeActions />
      </div>
      <p className="mt-2 text-sm text-sub">질문 {QUESTION_COUNT}개 · 약 3분 · 로그인 없음</p>
      <ParticipantCount />
    </main>
  );
}
