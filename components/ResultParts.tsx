"use client";
/**
 * 결과 페이지 S-04에서 보기 방식(F-11)에 따라 달라지는 조각들.
 * 페이지 본문은 정적 생성하고, 주소의 s와 이 기기의 저장소가 필요한 부분만 여기서 그린다.
 */
import { CircleAlert, Info, LoaderCircle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AxisBars } from "@/components/AxisBars";
import { buttonClass } from "@/components/buttons";
import { Dialog } from "@/components/Dialog";
import { StartTestButton } from "@/components/StartTest";
import { useToast } from "@/components/Toast";
import { NEUTRAL_NOTICE_COUNT } from "@/lib/constants";
import { GROUP_CLASS } from "@/lib/groups";
import { resultPath } from "@/lib/site";
import type { Group, TypeCode } from "@/lib/types";
import { track } from "@/client/analytics";
import { getCardImage, useCardImageSrc } from "@/client/card-image";
import { useResultMode } from "@/client/result-mode";
import { saveCardImage, shareLink, shareOrigin } from "@/client/share";

type ResultProps = { type: TypeCode; alias: string; group: Group };

// ---------------- 유형 헤더 제목 (F-11)

export function ResultTitle({ type }: { type: TypeCode }) {
  const { mode } = useResultMode(type);
  const text =
    mode === "own"
      ? "당신의 유형은"
      : mode === "friend"
        ? "친구의 유형은"
        : mode === "browse"
          ? `${type} 유형은`
          : "";
  return <TitleLine text={text} />;
}

export function TitleLine({ text }: { text: string }) {
  return <p className="h-7 text-lg font-medium text-sub">{text}</p>;
}

// ---------------- 성향 막대 카드 (F-08)

export function AxisCard({ type, group }: { type: TypeCode; group: Group }) {
  const { mode, scores, lastResult } = useResultMode(type);
  if (!scores) return null; // s가 없거나 잘못됐으면 카드 전체를 숨긴다
  const showNeutralNote = mode === "own" && (lastResult?.neutralCount ?? 0) >= NEUTRAL_NOTICE_COUNT;
  return (
    <section aria-labelledby="axis-title" className="rounded-card bg-surface p-5 shadow-card">
      <h2 id="axis-title" className="mb-4 text-h2 font-bold">
        {mode === "friend" ? "친구의 성향" : "나의 성향"}
      </h2>
      <AxisBars scores={scores} fillClass={GROUP_CLASS[group].bg} />
      {showNeutralNote ? (
        <p className="mt-4 flex items-start gap-1.5 text-caption text-sub">
          <Info aria-hidden size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" />
          보통을 많이 골라서 결과가 덜 뚜렷할 수 있어요
        </p>
      ) : null}
    </section>
  );
}

/** 주소를 읽기 전 자리. 공유 링크(s 있음)로 들어올 때 화면이 밀리지 않게 막대 카드 크기만큼 잡아 둔다 */
export function AxisCardSkeleton() {
  return <div aria-hidden className="h-71 rounded-card bg-surface shadow-card" />;
}

// ---------------- 결과 카드 미리보기와 M-03

function CardViewer({
  open,
  src,
  alt,
  onClose,
}: {
  open: boolean;
  /** 정적 빌드에서 카드를 아직 그리는 중이면 null */
  src: string | null;
  alt: string;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={open}
      onDismiss={onClose}
      actions={
        <button type="button" autoFocus className={buttonClass("primary")} onClick={onClose}>
          닫기
        </button>
      }
    >
      {/* 만든 PNG를 그대로 보여 줘야 길게 눌러 저장할 수 있다 */}
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} className="mx-auto w-full max-w-80 rounded-btn" />
      ) : (
        <div aria-hidden className="mx-auto aspect-4/5 w-full max-w-80 rounded-btn bg-bg" />
      )}
      <p className="mt-3 text-center font-bold">이미지를 길게 눌러 저장해 주세요</p>
    </Dialog>
  );
}

export function CardPreview({ type, alias, group }: ResultProps) {
  const { s } = useResultMode(type);
  const [open, setOpen] = useState(false);
  const src = useCardImageSrc(type, s);
  const alt = `${type} ${alias} 결과 카드`;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${alt} 크게 보기`}
        className={`mx-auto block aspect-4/5 w-7/10 overflow-hidden rounded-card shadow-card ${GROUP_CLASS[group].soft}`}
      >
        {/* 이미지 최적화를 거치면 저장되는 PNG와 달라지므로 그대로 쓴다 */}
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" loading="lazy" className="size-full object-cover" />
        ) : null}
      </button>
      <CardViewer open={open} src={src} alt={alt} onClose={() => setOpen(false)} />
    </>
  );
}

// ---------------- 저장·공유·나도 테스트하기 (F-09, F-10, F-11)

function OwnActions({ type, alias, s }: { type: TypeCode; alias: string; s: string }) {
  const showToast = useToast();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const viewerSrc = useCardImageSrc(type, s);

  async function save() {
    if (saving) return;
    setSaving(true);
    setSaveError(false);
    try {
      const blob = await getCardImage(type, s);
      const result = await saveCardImage(blob, `mbti-test-${type}.png`);
      if (result === "downloaded") {
        showToast("이미지를 저장했어요");
        track("image_save", { method: "download" });
      } else if (result === "shared") {
        track("image_save", { method: "share_sheet" });
      } else if (result === "longpress") {
        setViewerOpen(true);
        track("image_save", { method: "long_press" });
      }
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  async function share() {
    const url = `${shareOrigin()}${resultPath(type, s)}&utm_source=share`;
    const result = await shareLink({
      title: `나의 성격 유형은 ${type} ${alias}`,
      text: "12개 질문으로 알아본 내 유형! 너도 해 봐",
      url,
    });
    if (result === "shared") track("share", { method: "share_sheet" });
    else if (result === "copied") {
      showToast("링크를 복사했어요");
      track("share", { method: "copy" });
    } else if (result === "manual") setManualUrl(url);
  }

  return (
    <div className="flex w-full flex-col gap-2">
      {saveError ? (
        <p role="alert" className="flex items-center gap-1.5 text-caption font-medium text-danger">
          <CircleAlert aria-hidden size={16} strokeWidth={1.75} />
          이미지를 만들지 못했어요. 다시 시도해 주세요
        </p>
      ) : null}
      <div className="flex gap-2 [&>*]:flex-1">
        <button
          type="button"
          onClick={save}
          disabled={saving}
          aria-busy={saving}
          className={buttonClass("secondary")}
        >
          {saving ? (
            <>
              <LoaderCircle aria-hidden size={20} strokeWidth={1.75} className="animate-spin" />
              이미지 만드는 중…
            </>
          ) : (
            "이미지로 저장"
          )}
        </button>
        <button type="button" onClick={share} className={buttonClass("primary")}>
          결과 공유하기
        </button>
      </div>
      <CardViewer
        open={viewerOpen}
        src={viewerSrc}
        alt={`${type} ${alias} 결과 카드`}
        onClose={() => setViewerOpen(false)}
      />
      <Dialog
        open={manualUrl !== null}
        onDismiss={() => setManualUrl(null)}
        actions={
          <button
            type="button"
            className={buttonClass("primary")}
            onClick={() => setManualUrl(null)}
          >
            닫기
          </button>
        }
      >
        <p className="font-bold">링크를 길게 눌러 복사해 주세요</p>
        <input
          readOnly
          autoFocus
          value={manualUrl ?? ""}
          aria-label="결과 링크"
          onFocus={(event) => event.currentTarget.select()}
          className="mt-3 h-12 w-full rounded-btn border border-line bg-bg px-3 text-sm"
        />
      </Dialog>
    </div>
  );
}

function Actions({ type, alias }: { type: TypeCode; alias: string }) {
  const { mode, s } = useResultMode(type);
  if (mode === null) return <div aria-hidden className="h-13 w-full" />;
  if (mode === "own" && s) return <OwnActions type={type} alias={alias} s={s} />;
  return (
    <StartTestButton
      source={mode === "friend" ? "friend" : "browse"}
      label="나도 테스트하기"
      className="w-full"
      onStart={() => {
        if (mode === "friend") track("cta_try_from_friend", { friend_type: type });
      }}
    />
  );
}

/** 1024px 미만: 하단 고정 바 (S-04, 높이 72px + 안전 영역) */
export function BottomBar({ type, alias }: { type: TypeCode; alias: string }) {
  return (
    <div
      data-bottom-bar
      className="fixed inset-x-0 bottom-0 z-20 bg-surface pb-[env(safe-area-inset-bottom)] shadow-bar lg:hidden"
    >
      <div className="mx-auto flex min-h-18 max-w-140 items-center px-5 py-2.5">
        <Actions type={type} alias={alias} />
      </div>
    </div>
  );
}

export function BottomBarSkeleton() {
  return (
    <div
      data-bottom-bar
      aria-hidden
      className="fixed inset-x-0 bottom-0 z-20 h-[calc(72px+env(safe-area-inset-bottom))] bg-surface shadow-bar lg:hidden"
    />
  );
}

/** 1024px 이상: 왼쪽 붙박이 열의 버튼 */
export function AsideActions({ type, alias }: { type: TypeCode; alias: string }) {
  return <Actions type={type} alias={alias} />;
}

// ---------------- 다시 테스트하기, 분석 이벤트

export function RetakeButton({ type }: { type: TypeCode }) {
  const { mode } = useResultMode(type);
  if (mode !== "own") return null;
  return (
    <StartTestButton
      source="retake"
      label="다시 테스트하기"
      variant="secondary"
      className="w-full"
    />
  );
}

export function ResultViewTracker({ type }: { type: TypeCode }) {
  const { mode } = useResultMode(type);
  const sent = useRef(false);
  useEffect(() => {
    if (mode === null || sent.current) return;
    sent.current = true;
    track("result_view", { type, mode });
  }, [mode, type]);
  return null;
}
