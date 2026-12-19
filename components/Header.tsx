/** 상단 바 (PRD 5.2): 왼쪽 로고(누르면 시작 화면), 오른쪽 "통계". 질문 화면에는 쓰지 않는다. */
import Link from "next/link";
import { SITE_NAME } from "@/lib/site";

function LogoMark() {
  return (
    <span aria-hidden className="grid grid-cols-2 gap-0.5">
      <span className="size-2.5 rounded-sm bg-nt" />
      <span className="size-2.5 rounded-sm bg-nf" />
      <span className="size-2.5 rounded-sm bg-sj" />
      <span className="size-2.5 rounded-sm bg-sp" />
    </span>
  );
}

export function Header() {
  return (
    <header className="mx-auto flex h-14 w-full max-w-270 items-center justify-between px-5">
      <Link
        href="/"
        className="-ml-2 flex min-h-11 items-center gap-2 rounded-btn px-2 font-extrabold"
      >
        <LogoMark />
        <span className="text-lg">{SITE_NAME}</span>
      </Link>
      <Link
        href="/stats"
        className="-mr-2 flex min-h-11 items-center rounded-btn px-3 font-medium text-sub hover:text-ink"
      >
        통계
      </Link>
    </header>
  );
}
