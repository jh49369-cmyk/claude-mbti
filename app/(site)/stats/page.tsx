/** S-05 통계 (PRD F-13) */
import type { Metadata } from "next";
import { StatsView } from "@/components/StatsView";
import { TYPE_PROFILES } from "@/lib/profiles";

export const metadata: Metadata = {
  title: "유형 분포 통계",
  description: "지금까지 테스트에 참여한 사람들의 16가지 성격 유형 분포를 보여 드려요.",
  alternates: { canonical: "/stats" },
};

export default function StatsPage() {
  const aliases = Object.fromEntries(TYPE_PROFILES.map((p) => [p.code, p.alias]));
  return (
    <main className="mx-auto w-full max-w-180 px-5 pt-4 pb-12">
      <h1 className="text-h1 font-bold">유형 분포</h1>
      <StatsView aliases={aliases} />
    </main>
  );
}
