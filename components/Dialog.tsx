"use client";
/**
 * 대화상자 M-01~M-04 (PRD 5.3 대화상자와 토스트, 5.8).
 * 화면을 50% 어둡게 덮고 가운데(모바일은 아래 시트)에 띄운다. 바깥 누르기와 ESC는 onDismiss(안전한 쪽)로 처리한다.
 * 브라우저 기본 <dialog>의 showModal을 써서 포커스가 밖으로 나가지 않게 한다. 처음 포커스는 autoFocus를 단 버튼이 받는다.
 */
import { useEffect, useId, useRef } from "react";

type DialogProps = {
  open: boolean;
  onDismiss: () => void;
  title?: string;
  children: React.ReactNode;
  actions: React.ReactNode;
};

export function Dialog({ open, onDismiss, title, children, actions }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocus.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocus.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={title ? titleId : undefined}
      onCancel={(event) => {
        event.preventDefault(); // ESC: 닫힘을 직접 처리해 상태와 맞춘다
        onDismiss();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onDismiss(); // 바깥(어두운 부분) 누르기
      }}
      className="animate-fade-in m-0 mt-auto w-full max-w-full rounded-t-card bg-surface p-0 text-ink shadow-float sm:m-auto sm:max-w-100 sm:rounded-card"
    >
      {open ? (
        <div className="flex flex-col gap-5 px-5 pt-6 pb-[calc(20px+env(safe-area-inset-bottom))] sm:p-6">
          {title ? (
            <h2 id={titleId} className="text-h2 font-bold">
              {title}
            </h2>
          ) : null}
          <div className="text-base">{children}</div>
          <div className="flex gap-2 [&>*]:flex-1">{actions}</div>
        </div>
      ) : null}
    </dialog>
  );
}
