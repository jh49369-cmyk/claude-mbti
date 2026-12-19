/**
 * S-04 결과 (PRD F-07~F-11, F-14). 16장을 빌드 때 정적으로 만든다.
 * 보기 방식·성향 막대·통계처럼 주소의 s와 기기 저장소가 필요한 부분만 브라우저에서 그린다.
 */
import { CircleAlert, CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  AsideActions,
  AxisCard,
  AxisCardSkeleton,
  BottomBar,
  BottomBarSkeleton,
  CardPreview,
  ResultTitle,
  ResultViewTracker,
  RetakeButton,
  TitleLine,
} from "@/components/ResultParts";
import { ResultStats, ResultStatsSkeleton } from "@/components/ResultStats";
import { LETTER_STAGGER_MS } from "@/lib/constants";
import { GROUP_CLASS, GROUP_LABEL } from "@/lib/groups";
import { getTypeProfile } from "@/lib/profiles";
import { DISCLAIMER, OG_BASE, SITE_NAME } from "@/lib/site";
import { TYPE_CODES, isTypeCode } from "@/lib/types";

export const dynamicParams = false;

export function generateStaticParams() {
  return TYPE_CODES.map((type) => ({ type }));
}

export async function generateMetadata({ params }: PageProps<"/result/[type]">): Promise<Metadata> {
  const { type } = await params;
  if (!isTypeCode(type)) return {};
  const profile = getTypeProfile(type);
  const title = `${type} ${profile.alias}`;
  return {
    title,
    description: profile.summary,
    alternates: { canonical: `/result/${type}` },
    openGraph: {
      ...OG_BASE,
      title: `${title} | ${SITE_NAME}`,
      description: profile.summary,
      url: `/result/${type}`,
    },
  };
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-card bg-surface p-5 shadow-card">
      <h2 className="text-h2 font-bold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

export default async function ResultPage({ params }: PageProps<"/result/[type]">) {
  const { type } = await params;
  if (!isTypeCode(type)) notFound();
  const profile = getTypeProfile(type);
  const colors = GROUP_CLASS[profile.group];

  const cardProps = { type, alias: profile.alias, group: profile.group };

  return (
    <>
      <main className="mx-auto w-full max-w-140 px-5 pb-12 lg:grid lg:max-w-270 lg:grid-cols-[400px_minmax(0,1fr)] lg:items-start lg:gap-12">
        <aside className="pt-4 lg:sticky lg:top-4 lg:pt-6">
          <Suspense fallback={<TitleLine text="" />}>
            <ResultTitle type={type} />
          </Suspense>
          <h1 className={`mt-1 text-display font-extrabold tracking-wide ${colors.text}`}>
            {[...type].map((letter, i) => (
              <span
                key={i}
                className="animate-letter-in inline-block"
                style={{ animationDelay: `${i * LETTER_STAGGER_MS}ms` }}
              >
                {letter}
              </span>
            ))}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <p className="text-question font-bold">{profile.alias}</p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-sm font-bold ${colors.soft} ${colors.text}`}
            >
              {GROUP_LABEL[profile.group]}
            </span>
          </div>
          <p className="mt-2 text-sub">{profile.summary}</p>
          <ul
            className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-sm font-medium"
            aria-label="키워드"
          >
            {profile.keywords.map((keyword) => (
              <li key={keyword} className={colors.text}>
                #{keyword}
              </li>
            ))}
          </ul>

          <div className="mt-6 hidden flex-col gap-5 lg:flex">
            <Suspense fallback={null}>
              <CardPreview {...cardProps} />
            </Suspense>
            <Suspense fallback={<div className="h-13" />}>
              <AsideActions type={type} alias={profile.alias} />
            </Suspense>
          </div>
        </aside>

        <div className="mt-6 flex flex-col gap-4 lg:mt-6">
          <Suspense fallback={<AxisCardSkeleton />}>
            <AxisCard type={type} group={profile.group} />
          </Suspense>

          <div className="py-2 lg:hidden">
            <Suspense fallback={null}>
              <CardPreview {...cardProps} />
            </Suspense>
          </div>

          <Section title="이런 특징이 있어요">
            <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-line">
              {profile.traits.map((trait) => (
                <li key={trait}>{trait}</li>
              ))}
            </ul>
          </Section>

          <Section title="강점">
            <ul className="flex flex-col gap-2">
              {profile.strengths.map((item) => (
                <li key={item} className="flex gap-2">
                  <CircleCheck
                    aria-hidden
                    size={20}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-success"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="조심하면 좋은 점">
            <ul className="flex flex-col gap-2">
              {profile.weaknesses.map((item) => (
                <li key={item} className="flex gap-2">
                  <CircleAlert
                    aria-hidden
                    size={20}
                    strokeWidth={1.75}
                    className="mt-0.5 shrink-0 text-caution"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="이런 일이 잘 맞을 수 있어요">
            <ul className="flex flex-wrap gap-2">
              {profile.careers.map((career) => (
                <li
                  key={career}
                  className={`rounded-full px-3 py-1 text-sm font-medium ${colors.soft}`}
                >
                  {career}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-caption text-sub">재미로 보는 참고 정보예요</p>
          </Section>

          <Suspense fallback={<ResultStatsSkeleton />}>
            <ResultStats type={type} />
          </Suspense>

          <Suspense fallback={null}>
            <RetakeButton type={type} />
          </Suspense>
          <p className="text-center text-caption text-sub">{DISCLAIMER.result}</p>
        </div>
      </main>

      <Suspense fallback={<BottomBarSkeleton />}>
        <BottomBar type={type} alias={profile.alias} />
      </Suspense>
      <Suspense fallback={null}>
        <ResultViewTracker type={type} />
      </Suspense>
    </>
  );
}
