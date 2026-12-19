/** 푸터 (PRD 5.2, F-16): 비공식 고지 한 줄과 [안내] [개인정보 처리방침]. 모든 페이지에 둔다. */
import Link from "next/link";
import { DISCLAIMER } from "@/lib/site";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex w-full max-w-270 flex-col gap-1 px-5 py-6 text-caption text-sub">
        <p>{DISCLAIMER.footer}</p>
        <nav aria-label="사이트 정보" className="-ml-2 flex items-center">
          <Link href="/about" className="flex min-h-11 items-center px-2 hover:text-ink">
            안내
          </Link>
          <span aria-hidden>·</span>
          <Link href="/about#privacy" className="flex min-h-11 items-center px-2 hover:text-ink">
            개인정보 처리방침
          </Link>
        </nav>
      </div>
    </footer>
  );
}
