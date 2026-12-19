/** S-07 안내 (PRD F-16): 테스트 방식 / 꼭 알아 두세요 / 개인정보 처리방침 / 문의 */
import type { Metadata } from "next";
import { QUESTION_COUNT, STATS_MIN_PARTICIPANTS } from "@/lib/constants";
import { AXIS_LETTERS, LETTER_LABEL } from "@/lib/groups";
import { MAX_AXIS_SCORE } from "@/lib/scoring";
import { CONTACT_EMAIL, DISCLAIMER, SITE_NAME, TRADEMARK_NOTICE } from "@/lib/site";
import { AXES } from "@/lib/types";

export const metadata: Metadata = {
  title: "안내",
  description: `${SITE_NAME}의 판정 방식, 비공식 고지, 개인정보 처리방침을 알려 드려요.`,
  alternates: { canonical: "/about" },
};

const GA_ENABLED = Boolean(process.env.NEXT_PUBLIC_GA_ID);

function Section({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="text-h2 font-bold">{title}</h2>
      <div className="mt-3 flex flex-col gap-3 text-ink [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5">
        {children}
      </div>
    </section>
  );
}

export default function AboutPage() {
  const axisNames = AXES.map((axis) => {
    const [a, b] = AXIS_LETTERS[axis];
    return `${LETTER_LABEL[a]}(${a})–${LETTER_LABEL[b]}(${b})`;
  }).join(", ");

  return (
    <main className="mx-auto flex w-full max-w-160 flex-col gap-10 px-5 pt-4 pb-12">
      <h1 className="text-h1 font-bold">안내</h1>

      <Section title="테스트 방식">
        <p>
          {QUESTION_COUNT}개의 문장에 “매우 그렇다”부터 “전혀 아니다”까지 다섯 단계로 답해요. 네
          가지 축({axisNames})마다 문장이 {QUESTION_COUNT / AXES.length}개씩 있어요.
        </p>
        <ul>
          <li>
            답을 +2점부터 −2점까지 점수로 바꿔 축마다 더해요. 한 축의 점수는 −{MAX_AXIS_SCORE}점부터
            +{MAX_AXIS_SCORE}점이에요.
          </li>
          <li>
            한쪽으로만 답하는 습관이 결과를 정하지 않도록, 축마다 반대쪽 성향을 묻는 문장을 하나씩
            섞었어요.
          </li>
          <li>
            점수가 정확히 0이면 뒤쪽 글자(I, N, F, P)로 정하고, 성향 막대에 “반반이에요”라고 보여
            드려요.
          </li>
          <li>
            성향 막대의 비율은 점수를 50~100%로 옮긴 값이에요. 점수가 클수록 그쪽에 더 가깝다는
            뜻이에요.
          </li>
        </ul>
      </Section>

      <Section title="꼭 알아 두세요">
        <ul>
          <li>{DISCLAIMER.result}</li>
          <li>질문이 {QUESTION_COUNT}개뿐인 짧은 테스트라 실제 성향과 다를 수 있어요.</li>
          <li>채용·진단 목적으로 쓰지 마세요. 사람을 평가하거나 나누는 데 쓰기에는 맞지 않아요.</li>
          <li>{TRADEMARK_NOTICE}</li>
        </ul>
      </Section>

      <Section id="privacy" title="개인정보 처리방침">
        <p>{SITE_NAME}은 회원 가입이 없고, 이름·이메일·전화번호를 받지 않아요.</p>
        <ul>
          <li>
            <strong>모으는 것</strong>: 브라우저에서 무작위로 만든 익명 ID, 고른 답 {QUESTION_COUNT}
            개, 판정된 유형과 점수
            {GA_ENABLED ? ", 방문 분석 쿠키(Google Analytics)" : ""}
          </li>
          <li>
            <strong>모으지 않는 것</strong>: IP 주소는 저장하지 않아요. 익명 ID는 방문 분석 도구에
            보내지 않아요.
          </li>
          <li>
            <strong>쓰는 곳</strong>: 유형 분포 통계(참여자가 {STATS_MIN_PARTICIPANTS}명 이상일 때
            공개)
            {GA_ENABLED ? "와 서비스 개선을 위한 방문 분석" : ""}
          </li>
          <li>
            <strong>보관 기간</strong>: 서비스를 운영하는 동안 보관하고, 서비스를 마칠 때 지우고
            유형별 합계만 남겨요.
          </li>
          <li>
            <strong>기기에 저장하는 것</strong>: 진행 중인 답(7일 뒤 삭제), 마지막 결과, 익명 ID를
            이 브라우저에만 저장해요. 브라우저의 사이트 데이터를 지우면 함께 지워지고, 서버의
            기록과도 연결이 끊겨요.
          </li>
          {GA_ENABLED ? (
            <li>
              <strong>거부하는 방법</strong>: 브라우저 설정에서 쿠키를 차단하면 방문 분석을 거부할
              수 있어요. 테스트는 그대로 할 수 있어요.
            </li>
          ) : null}
        </ul>
      </Section>

      {CONTACT_EMAIL ? (
        <Section title="문의">
          <p>
            궁금한 점이나 고칠 점은{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-primary underline underline-offset-4"
            >
              {CONTACT_EMAIL}
            </a>
            로 알려 주세요.
          </p>
        </Section>
      ) : null}
    </main>
  );
}
