"use client";
/**
 * 통계 화면 S-05 (PRD F-13). 막대 길이는 가장 많은 유형을 100%로 둔 상대 길이, 글자는 전체 대비 비율.
 * 차트 라이브러리 없이 CSS 막대로 그리고, 같은 숫자를 담은 표를 스크린 리더용으로 둔다.
 */
import { useEffect, useState } from "react";
import { StartTestButton } from "@/components/StartTest";
import { STATS_MIN_PARTICIPANTS } from "@/lib/constants";
import { AXIS_LETTERS, LETTER_LABEL } from "@/lib/groups";
import { axisShares, isStatsPublic, typeRows, type StatsPayload } from "@/lib/stats";
import { track } from "@/client/analytics";
import { useStats } from "@/client/api";
import { useLastResult } from "@/client/storage";

const TIME_FORMAT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function Skeleton() {
  return (
    <div aria-busy className="flex flex-col gap-6">
      <div aria-hidden className="flex flex-col gap-2">
        <div className="animate-pulse-soft h-6 w-3/5 rounded-full bg-track" />
        <div className="animate-pulse-soft h-4 w-2/5 rounded-full bg-track" />
      </div>
      <ul aria-hidden className="flex flex-col gap-3">
        {Array.from({ length: 16 }, (_, i) => (
          <li key={i} className="flex items-center gap-3">
            <div className="h-4 w-11 rounded-full bg-track" />
            <div
              className="animate-pulse-soft h-4 rounded-full bg-track"
              style={{ width: `${70 - i * 3.5}%` }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function Distribution({
  stats,
  myType,
  aliases,
}: {
  stats: StatsPayload;
  myType: string | null;
  aliases: Record<string, string>;
}) {
  const [order, setOrder] = useState<"count" | "code">("count");
  const rows = typeRows(stats, order);
  const max = Math.max(...rows.map((r) => r.count), 1);
  const toggle = (value: "count" | "code", label: string) => (
    <button
      type="button"
      aria-pressed={order === value}
      onClick={() => setOrder(value)}
      className={`min-h-11 flex-1 rounded-btn px-4 text-sm font-bold transition ${
        order === value ? "bg-surface text-ink shadow-card" : "text-sub hover:text-ink"
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      <p className="mt-1 text-lg">
        지금까지 <strong>{stats.total.toLocaleString("ko-KR")}명</strong>이 참여했어요
      </p>
      <p className="text-caption text-sub">
        5분마다 갱신 · 마지막 갱신 {TIME_FORMAT.format(new Date(stats.updatedAt))}
      </p>

      <div role="group" aria-label="정렬" className="mt-6 flex w-60 gap-1 rounded-btn bg-track p-1">
        {toggle("count", "많은 순")}
        {toggle("code", "유형 순")}
      </div>

      <ul aria-hidden className="mt-5 flex flex-col gap-2.5">
        {rows.map((row) => {
          const mine = row.code === myType;
          return (
            <li key={row.code} className="flex items-center gap-3">
              <span className="w-11 shrink-0 font-bold tabular-nums">{row.code}</span>
              <span className="hidden w-28 shrink-0 truncate text-caption text-sub lg:inline">
                {aliases[row.code]}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block h-4 rounded-full ${mine ? "bg-primary" : "bg-line"}`}
                  style={{ width: `${(row.count / max) * 100}%`, minWidth: "4px" }}
                />
              </span>
              <span className="w-26 shrink-0 text-right text-sm tabular-nums">
                {row.percent.toFixed(1)}%{" "}
                <span className="text-sub">({row.count.toLocaleString("ko-KR")})</span>
              </span>
              <span className="w-6 shrink-0">
                {mine ? (
                  <span className="rounded-full bg-primary px-1.5 text-caption font-bold text-surface">
                    나
                  </span>
                ) : null}
              </span>
            </li>
          );
        })}
      </ul>

      <table className="sr-only">
        <caption>유형별 참여자 수</caption>
        <thead>
          <tr>
            <th scope="col">유형</th>
            <th scope="col">비율</th>
            <th scope="col">인원</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.code}>
              <th scope="row">
                {row.code} {aliases[row.code]}
                {row.code === myType ? " (내 유형)" : ""}
              </th>
              <td>{row.percent.toFixed(1)}%</td>
              <td>{row.count.toLocaleString("ko-KR")}명</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-10 text-h2 font-bold">축별 분포</h2>
      <ul className="mt-4 flex flex-col gap-4">
        {axisShares(stats).map(({ axis, first, second }) => {
          const [a, b] = AXIS_LETTERS[axis];
          return (
            <li key={axis}>
              <p className="sr-only">{`${LETTER_LABEL[a]} ${first.percent}%, ${LETTER_LABEL[b]} ${second.percent}%`}</p>
              <div aria-hidden className="flex items-center gap-2 text-sm">
                <span className="w-12 shrink-0">{`${LETTER_LABEL[a]} ${a}`}</span>
                <span className="w-9 shrink-0 text-right font-bold tabular-nums">
                  {first.percent}%
                </span>
                <span className="flex h-3 flex-1 overflow-hidden rounded-full bg-track">
                  <span className="h-full bg-primary" style={{ width: `${first.percent}%` }} />
                </span>
                <span className="w-9 shrink-0 font-bold tabular-nums">{second.percent}%</span>
                <span className="w-12 shrink-0 text-right">{`${b} ${LETTER_LABEL[b]}`}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}

export function StatsView({ aliases }: { aliases: Record<string, string> }) {
  const { state, retry } = useStats();
  const lastResult = useLastResult();

  useEffect(() => {
    track("stats_view");
  }, []);

  let body: React.ReactNode;
  if (state.status === "loading") body = <Skeleton />;
  else if (state.status === "error") {
    body = (
      <div className="rounded-card bg-surface p-6 shadow-card">
        <p className="text-danger">통계를 불러오지 못했어요</p>
        <button
          type="button"
          onClick={retry}
          className="mt-1 min-h-11 font-bold text-primary underline-offset-4 hover:underline"
        >
          다시 시도
        </button>
      </div>
    );
  } else if (!isStatsPublic(state.stats)) {
    body = (
      <div className="rounded-card bg-surface p-6 shadow-card">
        <p>
          아직 참여자가 {STATS_MIN_PARTICIPANTS}명이 안 돼서 통계를 모으는 중이에요. 첫 참여자 중 한
          명이 되어 주세요!
        </p>
        <StartTestButton source="home" label="테스트 시작하기" className="mt-5 w-full" />
      </div>
    );
  } else {
    body = <Distribution stats={state.stats} myType={lastResult?.type ?? null} aliases={aliases} />;
  }

  const showCta = state.status === "ok" && isStatsPublic(state.stats) && !lastResult;
  return (
    <div className="mt-4">
      {body}
      {showCta ? (
        <StartTestButton source="home" label="나도 테스트하기" className="mt-10 w-full" />
      ) : null}
    </div>
  );
}
