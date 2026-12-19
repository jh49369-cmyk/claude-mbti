/** S-02 질문, S-03 분석 중 (PRD F-02~F-06). 문항은 페이지에 포함되어 진행 중에는 네트워크를 쓰지 않는다. */
import type { Metadata } from "next";
import { Suspense } from "react";
import { TestRunner, TestShell } from "@/components/TestRunner";

export const metadata: Metadata = {
  title: "테스트",
  robots: { index: false },
};

export default function TestPage() {
  return (
    <Suspense fallback={<TestShell />}>
      <TestRunner />
    </Suspense>
  );
}
