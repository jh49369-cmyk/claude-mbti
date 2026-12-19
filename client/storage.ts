/**
 * 이 기기의 브라우저 저장소 읽기·쓰기 (PRD F-05, F-11, F-12, 7.3).
 * 저장소가 막혀 있거나(사생활 보호 모드 등) 값이 깨져 있어도 화면은 동작해야 한다.
 */
import { useMemo, useSyncExternalStore } from "react";
import { PROGRESS_TTL_MS, QUESTION_COUNT } from "@/lib/constants";
import { QUESTION_VERSION } from "@/lib/content";
import { isAnswerValue, isTypeCode, type AnswerValue, type TypeCode } from "@/lib/types";
import { isUuid } from "@/lib/validate";

export const STORAGE_KEYS = {
  anonId: "mbti-test:anonId",
  progress: "mbti-test:progress",
  lastResult: "mbti-test:lastResult",
} as const;

const INTENT_KEY = "mbti-test:intent"; // sessionStorage: 테스트를 어떻게 시작했는지 (F-17)
const CHANGE_EVENT = "mbti-test:storage";

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    // 저장이 막혀도 이번 화면은 메모리 상태로 계속 진행한다
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGE_EVENT, onChange);
  };
}

/** 저장된 문자열을 그대로 구독한다. 서버 렌더링과 하이드레이션 중에는 null이다. */
export function useStoredString(key: string): string | null {
  return useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
}

// ---------------- 익명 ID (F-12)

function randomUuid(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40; // 버전 4
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80; // 변형 비트
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function getAnonId(): string {
  const saved = read(STORAGE_KEYS.anonId);
  if (isUuid(saved)) return saved;
  const created = randomUuid();
  write(STORAGE_KEYS.anonId, created);
  return created;
}

// ---------------- 진행 상태 (F-05)

export type Progress = {
  version: number;
  answers: (AnswerValue | null)[];
  /** 마지막으로 보던 질문 번호 (1부터) */
  current: number;
  startedAt: number;
  updatedAt: number;
};

export type ProgressLoad = {
  progress: Progress | null;
  /** 저장된 진행을 버린 이유. 문항 개정이면 화면에 알린다 (4.4) */
  discarded: "expired" | "version" | null;
};

function isProgress(value: unknown): value is Progress {
  if (typeof value !== "object" || value === null) return false;
  const p = value as Record<string, unknown>;
  return (
    typeof p.version === "number" &&
    typeof p.current === "number" &&
    typeof p.startedAt === "number" &&
    typeof p.updatedAt === "number" &&
    Array.isArray(p.answers) &&
    p.answers.length === QUESTION_COUNT &&
    p.answers.every((a) => a === null || isAnswerValue(a))
  );
}

export function newProgress(now = Date.now()): Progress {
  return {
    version: QUESTION_VERSION,
    answers: Array.from({ length: QUESTION_COUNT }, () => null),
    current: 1,
    startedAt: now,
    updatedAt: now,
  };
}

export function loadProgress(now = Date.now()): ProgressLoad {
  const raw = read(STORAGE_KEYS.progress);
  if (!raw) return { progress: null, discarded: null };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    data = null;
  }
  if (!isProgress(data)) {
    write(STORAGE_KEYS.progress, null);
    return { progress: null, discarded: null };
  }
  if (data.version !== QUESTION_VERSION) {
    write(STORAGE_KEYS.progress, null);
    return { progress: null, discarded: "version" };
  }
  if (now - data.updatedAt > PROGRESS_TTL_MS) {
    write(STORAGE_KEYS.progress, null);
    return { progress: null, discarded: "expired" };
  }
  return { progress: data, discarded: null };
}

export function saveProgress(progress: Progress): void {
  write(STORAGE_KEYS.progress, JSON.stringify(progress));
}

export function clearProgress(): void {
  write(STORAGE_KEYS.progress, null);
}

export function answeredCount(answers: readonly (AnswerValue | null)[]): number {
  return answers.filter((a) => a !== null).length;
}

/** 아직 답하지 않은 첫 질문 번호 (1부터). 모두 답했으면 QUESTION_COUNT + 1 */
export function firstUnanswered(answers: readonly (AnswerValue | null)[]): number {
  const index = answers.findIndex((a) => a === null);
  return index === -1 ? QUESTION_COUNT + 1 : index + 1;
}

/** 이어 할 질문 번호: 마지막으로 보던 질문, 단 미응답 질문을 건너뛰지 않게 */
export function resumeQuestion(progress: Progress): number {
  return Math.max(1, Math.min(progress.current, firstUnanswered(progress.answers), QUESTION_COUNT));
}

// ---------------- 마지막 결과 (F-11)

export type LastResult = {
  type: TypeCode;
  s: string;
  neutralCount: number;
  completedAt: number;
};

export function parseLastResult(raw: string | null): LastResult | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const r = data as Record<string, unknown>;
    if (
      typeof r.type === "string" &&
      isTypeCode(r.type) &&
      typeof r.s === "string" &&
      typeof r.neutralCount === "number" &&
      typeof r.completedAt === "number"
    ) {
      return { type: r.type, s: r.s, neutralCount: r.neutralCount, completedAt: r.completedAt };
    }
  } catch {
    // 깨진 값은 없는 것으로 본다
  }
  return null;
}

export function saveLastResult(result: LastResult): void {
  write(STORAGE_KEYS.lastResult, JSON.stringify(result));
}

export function useLastResult(): LastResult | null {
  const raw = useStoredString(STORAGE_KEYS.lastResult);
  return useMemo(() => parseLastResult(raw), [raw]);
}

// ---------------- 시작 방식 (F-17 이벤트용, 탭 하나에서만 유지)

export type StartIntent =
  "fresh:home" | "fresh:friend" | "fresh:browse" | "fresh:retake" | "resume";

export function setStartIntent(intent: StartIntent): void {
  try {
    window.sessionStorage.setItem(INTENT_KEY, intent);
  } catch {
    // 분석용 값이라 실패해도 된다
  }
}

export function takeStartIntent(): StartIntent | null {
  try {
    const value = window.sessionStorage.getItem(INTENT_KEY);
    window.sessionStorage.removeItem(INTENT_KEY);
    return value === "fresh:home" ||
      value === "fresh:friend" ||
      value === "fresh:browse" ||
      value === "fresh:retake" ||
      value === "resume"
      ? value
      : null;
  } catch {
    return null;
  }
}
