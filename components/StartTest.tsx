"use client";
/**
 * 테스트 시작하기 (PRD F-01, F-05, F-11): 저장된 진행이 있으면 M-01 이어하기 대화상자를 띄운다.
 * 시작 화면의 주 버튼, 결과 페이지의 [나도 테스트하기]·[다시 테스트하기], 통계 빈 상태 버튼이 함께 쓴다.
 */
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { buttonClass } from "@/components/buttons";
import { Dialog } from "@/components/Dialog";
import { useToast } from "@/components/Toast";
import { track } from "@/client/analytics";
import {
  answeredCount,
  clearProgress,
  loadProgress,
  resumeQuestion,
  setStartIntent,
  type Progress,
} from "@/client/storage";

export type StartSource = "home" | "friend" | "browse" | "retake";

export function useStartTest(source: StartSource): {
  start: () => void;
  dialog: React.ReactNode;
} {
  const router = useRouter();
  const showToast = useToast();
  const [saved, setSaved] = useState<Progress | null>(null);

  const startFresh = useCallback(() => {
    clearProgress();
    setStartIntent(`fresh:${source}`);
    router.push("/test?q=1");
  }, [router, source]);

  const start = useCallback(() => {
    const { progress, discarded } = loadProgress();
    if (progress && answeredCount(progress.answers) > 0) {
      setSaved(progress);
      return;
    }
    // 문항이 바뀌어 옛 진행을 버렸을 때만 알린다 (PRD 4.4 문항 개정)
    if (discarded === "version") showToast("질문이 새로 바뀌어서 처음부터 시작해요");
    startFresh();
  }, [showToast, startFresh]);

  const resume = useCallback(() => {
    if (!saved) return;
    const question = resumeQuestion(saved);
    setSaved(null);
    setStartIntent("resume");
    track("test_resume", { question });
    router.push(`/test?q=${question}`);
  }, [router, saved]);

  const dialog = (
    <Dialog
      open={saved !== null}
      onDismiss={() => setSaved(null)}
      actions={
        <>
          <button
            type="button"
            className={buttonClass("secondary")}
            onClick={() => {
              setSaved(null);
              startFresh();
            }}
          >
            처음부터
          </button>
          <button type="button" autoFocus className={buttonClass("primary")} onClick={resume}>
            이어서 하기
          </button>
        </>
      }
    >
      <p className="text-lg font-bold">
        지난번에 {saved ? answeredCount(saved.answers) : 0}번 질문까지 답했어요. 이어서 할까요?
      </p>
    </Dialog>
  );

  return { start, dialog };
}

export function StartTestButton({
  source,
  label,
  variant = "primary",
  size = "md",
  className = "",
  onStart,
}: {
  source: StartSource;
  label: string;
  variant?: "primary" | "secondary";
  size?: "lg" | "md";
  className?: string;
  onStart?: () => void;
}) {
  const { start, dialog } = useStartTest(source);
  return (
    <>
      <button
        type="button"
        className={`${buttonClass(variant, size)} ${className}`}
        onClick={() => {
          onStart?.();
          start();
        }}
      >
        {label}
      </button>
      {dialog}
    </>
  );
}
