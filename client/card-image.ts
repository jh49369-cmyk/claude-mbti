/**
 * 결과 카드 이미지 (PRD F-09). 평소 빌드는 서버(/api/card)가 그린 PNG를 쓰고,
 * GitHub Pages 정적 빌드(STATIC_SITE)는 서버가 없어서 브라우저가 Canvas로 그린 PNG(client/card-canvas.ts)를 쓴다.
 */
import { useEffect, useState } from "react";
import { CARD_TIMEOUT_MS } from "@/lib/constants";
import { STATIC_SITE, cardImagePath } from "@/lib/site";
import type { TypeCode } from "@/lib/types";
import { CardImageError, fetchCardImage } from "@/client/share";

/** 미리보기와 저장이 같은 카드를 두 번 그리지 않게, 그린 결과를 카드마다 하나씩 둔다 */
const drawn = new Map<string, Promise<Blob>>();

function cardKey(type: TypeCode, s: string | null): string {
  return `${type}:${s ?? ""}`;
}

function drawInBrowser(type: TypeCode, s: string | null): Promise<Blob> {
  const key = cardKey(type, s);
  let blob = drawn.get(key);
  if (!blob) {
    blob = import("@/client/card-canvas").then(({ drawCard }) => drawCard(type, s));
    blob.catch(() => drawn.delete(key)); // 실패한 것은 다음에 다시 그린다
    drawn.set(key, blob);
  }
  return blob;
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new CardImageError("이미지 생성 시간 초과")), ms);
    promise.then(
      (value) => {
        window.clearTimeout(timer);
        resolve(value);
      },
      () => {
        window.clearTimeout(timer);
        reject(new CardImageError("이미지 생성 실패"));
      },
    );
  });
}

/** 저장할 카드 PNG. 제한 시간(F-09 5초)을 넘기거나 실패하면 CardImageError */
export function getCardImage(type: TypeCode, s: string | null): Promise<Blob> {
  if (!STATIC_SITE) return fetchCardImage(cardImagePath(type, s), CARD_TIMEOUT_MS);
  return withTimeout(drawInBrowser(type, s), CARD_TIMEOUT_MS);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/**
 * 카드 미리보기와 길게 눌러 저장(M-03)에 쓰는 이미지 주소.
 * 평소 빌드는 /api/card 주소를 바로, 정적 빌드는 그린 뒤 data: 주소를 돌려준다(그리기 전에는 null).
 * data: 주소는 blob: 주소와 달리 다 쓴 뒤 해제할 필요가 없다.
 */
export function useCardImageSrc(type: TypeCode, s: string | null): string | null {
  const key = cardKey(type, s);
  const [drawnSrc, setDrawnSrc] = useState<{ key: string; src: string } | null>(null);

  useEffect(() => {
    if (!STATIC_SITE) return;
    let active = true;
    drawInBrowser(type, s)
      .then(blobToDataUrl)
      .then(
        (src) => {
          if (active) setDrawnSrc({ key, src });
        },
        () => {
          // 미리보기는 빈 자리로 두고, 저장 버튼이 오류 문장을 보여 준다
        },
      );
    return () => {
      active = false;
    };
  }, [key, type, s]);

  if (!STATIC_SITE) return cardImagePath(type, s);
  return drawnSrc?.key === key ? drawnSrc.src : null;
}
