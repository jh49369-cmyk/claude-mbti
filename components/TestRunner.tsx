"use client";
/**
 * 질문 진행 S-02와 분석 중 S-03 (PRD F-02~F-06, F-12, F-17).
 *
 * 브라우저 기록: 질문마다 /test?q=N을 하나씩 쌓아 뒤로 가기가 이전 질문으로 가게 한다 (F-02).
 * 이 화면이 처음 연 질문(entryQ)부터 지금 질문까지 기록이 하나씩 쌓여 있다고 보고,
 * 끝나면 그만큼 되돌아간 뒤 결과 주소로 교체한다. 그래서 결과에서 뒤로 가면 시작 화면으로 간다 (5.2).
 */
import { ArrowLeft, X } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { buttonClass } from "@/components/buttons";
import { GatherCards } from "@/components/DecoCards";
import { Dialog } from "@/components/Dialog";
import { ProgressBar } from "@/components/ProgressBar";
import { ScaleButtons } from "@/components/ScaleButtons";
import {
  ANALYZE_MAX_MS,
  ANALYZE_MIN_MS,
  ANALYZE_MIN_REDUCED_MS,
  HALFWAY_QUESTION,
  QUESTION_COUNT,
  SELECT_FEEDBACK_MS,
  TRANSITION_MS,
} from "@/lib/constants";
import { QUESTIONS, QUESTION_VERSION, SCALE } from "@/lib/content";
import { formatScoreParam } from "@/lib/score-param";
import { scoreAnswers } from "@/lib/scoring";
import { resultPath } from "@/lib/site";
import type { AnswerValue } from "@/lib/types";
import { answersToString } from "@/lib/validate";
import { track } from "@/client/analytics";
import { recordResult } from "@/client/api";
import { useHydrated } from "@/client/result-mode";
import {
  answeredCount,
  clearProgress,
  firstUnanswered,
  getAnonId,
  loadProgress,
  newProgress,
  saveLastResult,
  saveProgress,
  takeStartIntent,
} from "@/client/storage";

type Answers = (AnswerValue | null)[];

function parseQuestion(raw: string | null): number | null {
  if (!raw || !/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= QUESTION_COUNT ? n : null;
}

/** 답하지 않은 질문을 건너뛰어 들어올 수 없다 (F-02) */
function clampQuestion(requested: number, answers: Answers): number {
  return Math.max(1, Math.min(requested, firstUnanswered(answers), QUESTION_COUNT));
}

/**
 * 지금 주소에서 q만 바꾼다. history API는 basePath(GitHub Pages의 /claude-mbti)와
 * 끝의 /(trailingSlash)를 붙여 주지 않으므로, 이미 붙어 있는 지금 경로를 그대로 쓴다.
 */
function questionUrl(q: number): string {
  return `${window.location.pathname}?q=${q}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function TopBar({
  current,
  onBack,
  onExit,
}: {
  current: number;
  onBack?: () => void;
  onExit?: () => void;
}) {
  const iconButton =
    "flex size-11 shrink-0 items-center justify-center rounded-full text-ink hover:bg-track";
  return (
    <div className="flex h-14 items-center gap-1">
      {onBack && current > 1 ? (
        <button type="button" aria-label="이전 질문" className={iconButton} onClick={onBack}>
          <ArrowLeft aria-hidden size={24} strokeWidth={1.75} />
        </button>
      ) : (
        <span aria-hidden className="size-11 shrink-0" />
      )}
      <ProgressBar current={current} total={QUESTION_COUNT} />
      <span className="w-16 shrink-0 text-center text-caption font-bold tabular-nums">
        {current} / {QUESTION_COUNT}
      </span>
      <button type="button" aria-label="테스트 그만두기" className={iconButton} onClick={onExit}>
        <X aria-hidden size={24} strokeWidth={1.75} />
      </button>
    </div>
  );
}

/** 저장된 진행을 읽기 전과 페이지를 내려받는 동안 보이는 빈 질문 화면 */
export function TestShell() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-140 flex-col px-3">
      <TopBar current={1} />
    </main>
  );
}

function Analyzing() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-10 pb-24">
      <GatherCards />
      <p role="status" className="text-h2 font-bold">
        답변을 바탕으로 유형을 찾는 중…
      </p>
    </div>
  );
}

function Runner() {
  const router = useRouter();
  const urlQuestion = parseQuestion(useSearchParams().get("q"));

  // 브라우저에서만 그려지는 컴포넌트라 첫 렌더에서 저장소를 읽어도 된다
  const [initial] = useState(() => {
    const progress = loadProgress().progress ?? newProgress();
    return { progress, q: clampQuestion(urlQuestion ?? 1, progress.answers) };
  });
  const [answers, setAnswers] = useState<Answers>(initial.progress.answers);
  const [phase, setPhase] = useState<"question" | "analyzing">("question");
  const [exitOpen, setExitOpen] = useState(false);
  const q = clampQuestion(urlQuestion ?? initial.q, answers);

  // 질문이 바뀐 방향(애니메이션)과 "절반 왔어요!" 표시 여부
  const [view, setView] = useState({ q, direction: "none", halfway: false });
  if (view.q !== q) {
    setView({
      q,
      direction: q > view.q ? "forward" : "back",
      halfway: q === HALFWAY_QUESTION && view.q === HALFWAY_QUESTION - 1,
    });
  }

  const entryQ = useRef(initial.q);
  const busy = useRef(false);
  const startTracked = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  // 주소가 실제 질문과 다르면 맞춘다 (미응답 질문으로 직접 들어온 경우)
  useEffect(() => {
    if (phase === "question" && urlQuestion !== q) {
      window.history.replaceState(null, "", questionUrl(q));
    }
  }, [phase, q, urlQuestion]);

  // 답하거나 질문을 옮길 때마다 저장한다 (F-05)
  useEffect(() => {
    if (phase !== "question") return;
    saveProgress({
      version: QUESTION_VERSION,
      answers,
      current: q,
      startedAt: initial.progress.startedAt,
      updatedAt: Date.now(),
    });
  }, [answers, initial.progress.startedAt, phase, q]);

  // 끝난 뒤 쌓인 질문 기록을 되돌렸으면 결과 주소로 교체한다. 기록 이동이 끝내 안 되면 3초 뒤 그냥 교체
  const [leaving, setLeaving] = useState<{ url: string; fromQ: number } | null>(null);
  const replaced = useRef(false);
  useEffect(() => {
    if (!leaving || replaced.current) return;
    const go = () => {
      if (replaced.current) return;
      replaced.current = true;
      router.replace(leaving.url);
    };
    if (urlQuestion !== leaving.fromQ) {
      go();
      return;
    }
    const timer = window.setTimeout(go, 3000);
    return () => window.clearTimeout(timer);
  }, [leaving, router, urlQuestion]);

  // 질문이 바뀌면 진술문으로 포커스를 옮겨 스크린 리더가 바로 읽게 한다 (S-02)
  useEffect(() => {
    if (phase === "question") headingRef.current?.focus({ preventScroll: true });
  }, [phase, view.q]);

  useEffect(() => {
    if (startTracked.current) return;
    startTracked.current = true;
    const intent = takeStartIntent();
    if (intent === "resume") return; // 이어 하기는 대화상자에서 test_resume으로 남겼다
    if (intent) track("test_start", { entry: intent.replace("fresh:", "") });
    else if (initial.q === 1 && answeredCount(initial.progress.answers) === 0) {
      track("test_start", { entry: "direct" });
    }
  }, [initial]);

  function unlockAfter(ms: number) {
    window.setTimeout(() => {
      busy.current = false;
    }, ms);
  }

  async function finish(finalAnswers: AnswerValue[], lastQ: number) {
    setPhase("analyzing");
    const { type, scores, neutralCount } = scoreAnswers(finalAnswers);
    const s = formatScoreParam(scores);
    saveLastResult({ type, s, neutralCount, completedAt: Date.now() });
    clearProgress();
    track("test_complete", {
      type,
      seconds: Math.round((Date.now() - initial.progress.startedAt) / 1000),
    });

    const recorded = recordResult({
      anonId: getAnonId(),
      answers: answersToString(finalAnswers),
      version: QUESTION_VERSION,
    });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // 최소 시간은 꼭 보여 주고, 기록이 늦어도 최대 시간이 지나면 넘어간다 (S-03)
    await Promise.all([
      sleep(reduced ? ANALYZE_MIN_REDUCED_MS : ANALYZE_MIN_MS),
      Promise.race([recorded, sleep(ANALYZE_MAX_MS)]),
    ]);

    const url = resultPath(type, s);
    const depth = lastQ - entryQ.current;
    if (depth <= 0) {
      router.replace(url);
      return;
    }
    // 기록 이동은 비동기라, 라우터가 앞 질문에 도착한 걸 확인한 뒤 교체한다 (아래 effect)
    setLeaving({ url, fromQ: lastQ });
    window.history.go(-depth);
  }

  function select(value: AnswerValue) {
    if (busy.current || phase !== "question" || exitOpen) return;
    busy.current = true;
    const next = answers.slice();
    next[q - 1] = value;
    setAnswers(next);
    track("question_answer", { question: q, value });

    const current = q;
    window.setTimeout(() => {
      if (current < QUESTION_COUNT) {
        window.history.pushState(null, "", questionUrl(current + 1));
        unlockAfter(TRANSITION_MS);
      } else {
        const complete = next.filter((a): a is AnswerValue => a !== null);
        if (complete.length === QUESTION_COUNT) void finish(complete, current);
        else busy.current = false;
      }
    }, SELECT_FEEDBACK_MS);
  }

  function goBack() {
    if (busy.current || q <= 1) return;
    busy.current = true;
    if (q > entryQ.current) {
      window.history.back();
    } else {
      // 이 화면이 쌓은 기록이 없으면(새로고침 등) 주소만 바꾼다
      entryQ.current = q - 1;
      window.history.replaceState(null, "", questionUrl(q - 1));
    }
    unlockAfter(TRANSITION_MS);
  }

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || exitOpen) return;
    const option = SCALE.find((o) => String(o.value) === event.key);
    if (!option) return;
    event.preventDefault();
    select(option.value);
  });

  useEffect(() => {
    const handler = (event: KeyboardEvent) => onKeyDown(event);
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const question = QUESTIONS[q - 1];
  if (!question) return null;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-140 flex-col px-3">
      <div className="sticky top-0 z-10 bg-bg">
        <TopBar current={q} onBack={goBack} onExit={() => setExitOpen(true)} />
        {view.halfway ? (
          <p
            key={view.q}
            data-keep-timing
            className="animate-halfway pointer-events-none absolute inset-x-0 top-full text-center text-caption font-bold text-primary"
          >
            절반 왔어요!
          </p>
        ) : null}
      </div>

      {phase === "analyzing" ? (
        <Analyzing />
      ) : (
        <div
          key={view.q}
          className={`flex flex-col px-2 pt-6 pb-8 ${
            view.direction === "forward"
              ? "animate-slide-in-right"
              : view.direction === "back"
                ? "animate-slide-in-left"
                : ""
          }`}
        >
          <p className="text-sm font-bold text-primary">Q{q}</p>
          <h1
            id="statement"
            ref={headingRef}
            tabIndex={-1}
            className="mt-2 min-h-[3lh] text-question font-bold"
          >
            {question.statement}
          </h1>
          <p className="mt-1 text-caption text-sub">나와 가까운 정도를 골라 주세요</p>
          <div className="mt-6">
            <ScaleButtons
              options={SCALE}
              selected={answers[q - 1] ?? null}
              labelledBy="statement"
              onSelect={select}
            />
          </div>
        </div>
      )}

      <Dialog
        open={exitOpen}
        onDismiss={() => setExitOpen(false)}
        actions={
          <>
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={() => {
                setExitOpen(false);
                router.push("/");
              }}
            >
              그만두기
            </button>
            <button
              type="button"
              autoFocus
              className={buttonClass("primary")}
              onClick={() => setExitOpen(false)}
            >
              계속하기
            </button>
          </>
        }
      >
        <p className="text-lg font-bold">테스트를 그만둘까요?</p>
        <p className="mt-1 text-sub">답변은 이 기기에 저장돼서 나중에 이어 할 수 있어요.</p>
      </Dialog>
    </main>
  );
}

export function TestRunner() {
  // 서버 렌더링과 하이드레이션 중에는 저장소를 읽을 수 없으므로 빈 화면을 먼저 그린다
  return useHydrated() ? <Runner /> : <TestShell />;
}
