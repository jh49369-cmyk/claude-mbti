/**
 * 사용 분석 이벤트 (PRD F-17). GA4 ID가 없으면 아무것도 보내지 않는다.
 * 익명 ID를 포함해 개인을 알아볼 수 있는 값은 보내지 않는다 (PRD 7.5).
 */

export type AnalyticsEvent =
  | "test_start"
  | "test_resume"
  | "question_answer"
  | "test_complete"
  | "result_view"
  | "image_save"
  | "share"
  | "cta_try_from_friend"
  | "stats_view";

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function track(event: AnalyticsEvent, params: Record<string, string | number> = {}): void {
  try {
    window.gtag?.("event", event, params);
  } catch {
    // 분석 실패가 화면 동작을 막으면 안 된다
  }
}
