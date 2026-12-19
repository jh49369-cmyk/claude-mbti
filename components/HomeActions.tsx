"use client";
/** 시작 화면 S-01의 움직이는 부분 (PRD F-01, F-05): 시작 버튼, 지난 결과 링크, 참여자 수. */
import Link from "next/link";
import { StartTestButton } from "@/components/StartTest";
import { TEXT_LINK } from "@/components/buttons";
import { isStatsPublic } from "@/lib/stats";
import { resultPath } from "@/lib/site";
import { useStats } from "@/client/api";
import { useLastResult } from "@/client/storage";

export function HomeActions() {
  const lastResult = useLastResult();
  return (
    <div className="flex flex-col">
      <StartTestButton source="home" label="테스트 시작하기" size="lg" className="w-full" />
      {/* 결과가 없을 때도 자리를 잡아 아래 줄이 밀리지 않게 한다 */}
      <div className="flex h-11 items-center justify-center">
        {lastResult ? (
          <Link href={resultPath(lastResult.type, lastResult.s)} className={TEXT_LINK}>
            지난 결과 다시 보기 ({lastResult.type})
          </Link>
        ) : null}
      </div>
    </div>
  );
}

export function ParticipantCount() {
  const { state } = useStats();
  // 숫자가 늦게 와도 화면이 밀리지 않게 줄 높이를 미리 잡는다. 30명 미만·실패면 비워 둔다
  return (
    <p className="flex h-6 items-center text-sm text-sub" aria-live="polite">
      {state.status === "loading" ? (
        <span aria-hidden className="animate-pulse-soft h-4 w-48 rounded-full bg-track" />
      ) : state.status === "ok" && isStatsPublic(state.stats) ? (
        <>지금까지 {state.stats.total.toLocaleString("ko-KR")}명이 참여했어요</>
      ) : null}
    </p>
  );
}
