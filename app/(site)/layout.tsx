/** 상단 바가 있는 화면들 (PRD 5.2). 질문 화면(/test)만 이 묶음 밖에 있다. */
import { Header } from "@/components/Header";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
    </>
  );
}
