/** S-08 찾을 수 없음: 길 잃은 사용자를 테스트로 안내한다. */
import Link from "next/link";
import { buttonClass, TEXT_LINK } from "@/components/buttons";
import { QuestionCard } from "@/components/DecoCards";
import { Header } from "@/components/Header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-140 flex-1 flex-col items-center px-5 pt-16 pb-12 text-center">
        <QuestionCard />
        <h1 className="mt-8 text-h1 font-bold">찾을 수 없는 페이지예요</h1>
        <Link href="/" className={`${buttonClass("primary", "lg")} mt-8 w-full`}>
          테스트 하러 가기
        </Link>
        <Link href="/stats" className={`${TEXT_LINK} mt-2`}>
          통계 보기
        </Link>
      </main>
    </>
  );
}
