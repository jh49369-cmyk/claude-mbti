"use client";
/** 결과 페이지 통계 요약 카드 (PRD F-14). 실패해도 결과 화면은 그대로다. */
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TEXT_LINK } from "@/components/buttons";
import { isStatsPublic, sharePercent, typeRank } from "@/lib/stats";
import { TYPE_CODES, type TypeCode } from "@/lib/types";
import { useStats } from "@/client/api";
import { useResultMode } from "@/client/result-mode";

function Frame({ children, busy = false }: { children: React.ReactNode; busy?: boolean }) {
  return (
    <section
      aria-labelledby="stats-summary-title"
      aria-busy={busy}
      className="rounded-card bg-surface p-5 shadow-card"
    >
      <h2 id="stats-summary-title" className="text-h2 font-bold">
        통계
      </h2>
      <div className="mt-2 min-h-14">{children}</div>
      <Link href="/stats" className={TEXT_LINK}>
        전체 통계 보기 <ArrowRight aria-hidden size={18} strokeWidth={1.75} />
      </Link>
    </section>
  );
}

export function ResultStatsSkeleton() {
  return (
    <Frame busy>
      <div aria-hidden className="flex flex-col gap-2 pt-1">
        <div className="animate-pulse-soft h-5 w-4/5 rounded-full bg-track" />
        <div className="animate-pulse-soft h-5 w-3/5 rounded-full bg-track" />
      </div>
    </Frame>
  );
}

export function ResultStats({ type }: { type: TypeCode }) {
  const { mode } = useResultMode(type);
  const { state, retry } = useStats();

  if (state.status === "loading" || mode === null) return <ResultStatsSkeleton />;
  if (state.status === "error") {
    return (
      <Frame>
        <p className="text-danger">통계를 불러오지 못했어요</p>
        <button
          type="button"
          onClick={retry}
          className="mt-1 min-h-11 font-bold text-primary underline-offset-4 hover:underline"
        >
          다시 시도
        </button>
      </Frame>
    );
  }

  const { stats } = state;
  if (!isStatsPublic(stats)) {
    return (
      <Frame>
        <p className="text-sub">아직 통계를 모으는 중이에요</p>
      </Frame>
    );
  }

  const percent = sharePercent(stats.byType[type], stats.total).toFixed(1);
  if (mode !== "own") {
    return (
      <Frame>
        <p>참여자의 {percent}%가 이 유형이에요</p>
      </Frame>
    );
  }
  const rank = typeRank(stats, type);
  return (
    <Frame>
      <p>
        참여자 {stats.total.toLocaleString("ko-KR")}명 중 <strong>{percent}%</strong>가 {type}예요
      </p>
      <p className="text-sub">
        {TYPE_CODES.length}개 유형 중 {rank === 1 ? "가장 많아요" : `${rank}번째로 많아요`}
      </p>
    </Frame>
  );
}
