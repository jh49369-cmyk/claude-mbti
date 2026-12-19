"use client";
/** 성공 알림 토스트 (PRD 5.3 대화상자와 토스트, 5.6). 화면 아래에 2초, 한 번에 하나. 오류는 토스트로 띄우지 않는다. */
import { CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { TOAST_MS } from "@/lib/constants";

type ShowToast = (message: string) => void;

const ToastContext = createContext<ShowToast>(() => {});

export function useToast(): ShowToast {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback<ShowToast>((message) => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), message });
    timer.current = window.setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 z-50 flex justify-center px-5 bottom-[calc(96px+env(safe-area-inset-bottom))] lg:bottom-8"
      >
        {toast ? (
          <p
            key={toast.id}
            className="animate-fade-in flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-3 text-base font-medium text-ink shadow-float"
          >
            <CircleCheck aria-hidden size={20} strokeWidth={1.75} className="text-success" />
            {toast.message}
          </p>
        ) : null}
      </div>
    </ToastContext.Provider>
  );
}
