/**
 * 결과 이미지 저장과 링크 공유 (PRD F-09, F-10). 인앱 브라우저 감지는 이 파일에서만 한다.
 * 저장: 다운로드 → 공유 시트(iOS) → 길게 눌러 저장(M-03)
 * 공유: 공유 시트 → 클립보드 → 직접 복사(M-04)
 */
import { BASE_PATH } from "@/lib/site";

const IN_APP_BROWSER =
  /KAKAOTALK|Instagram|FBAN|FBAV|FB_IAB|\bLine\/|NAVER\(inapp|DaumApps|everytimeApp|Twitter/i;

export function isInAppBrowser(userAgent: string): boolean {
  return IN_APP_BROWSER.test(userAgent);
}

/** iPadOS는 Mac처럼 보이므로 터치 지점 수로 구분한다 */
export function isIOS(userAgent: string, platform: string, maxTouchPoints: number): boolean {
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

/** 공유 링크의 앞부분 (하위 경로 포함). 설정이 없으면 지금 열린 주소를 쓴다 */
export function shareOrigin(): string {
  const fallback = `${window.location.origin}${BASE_PATH}`;
  return (process.env.NEXT_PUBLIC_SITE_URL || fallback).replace(/\/+$/, "");
}

function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

export class CardImageError extends Error {}

/** 카드 이미지를 받아 온다. 제한 시간을 넘기거나 실패하면 CardImageError (F-09) */
export async function fetchCardImage(path: string, timeoutMs: number): Promise<Blob> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(path, { signal: controller.signal });
    if (!response.ok) throw new CardImageError(`이미지 응답 ${response.status}`);
    return await response.blob();
  } catch (error) {
    if (error instanceof CardImageError) throw error;
    throw new CardImageError(isAbort(error) ? "이미지 생성 시간 초과" : "이미지 요청 실패");
  } finally {
    window.clearTimeout(timer);
  }
}

export type ImageSaveResult = "downloaded" | "shared" | "longpress" | "cancelled";

export async function saveCardImage(blob: Blob, filename: string): Promise<ImageSaveResult> {
  const { userAgent, platform, maxTouchPoints } = navigator;
  if (isInAppBrowser(userAgent)) return "longpress";

  if (isIOS(userAgent, platform, maxTouchPoints)) {
    // iOS에서는 다운로드가 '파일' 앱으로 가므로, 사진에 저장할 수 있는 공유 시트를 연다
    const file = new File([blob], filename, { type: blob.type || "image/png" });
    if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return "shared";
      } catch (error) {
        return isAbort(error) ? "cancelled" : "longpress";
      }
    }
    return "longpress";
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "downloaded";
}

export type ShareResult = "shared" | "copied" | "manual" | "cancelled";

export async function shareLink(data: {
  title: string;
  text: string;
  url: string;
}): Promise<ShareResult> {
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return "shared";
    } catch (error) {
      if (isAbort(error)) return "cancelled";
      // 공유 시트가 막혀 있으면 복사로 넘어간다
    }
  }
  try {
    await navigator.clipboard.writeText(data.url);
    return "copied";
  } catch {
    return "manual";
  }
}
