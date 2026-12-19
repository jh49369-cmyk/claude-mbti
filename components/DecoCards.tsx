/**
 * 장식용 유형 카드 (PRD 5.7 모티프). S-01 부채꼴 4장, S-08 물음표 한 장.
 * 누를 수 없고 스크린 리더에서 숨긴다 (5.8).
 */
import { GROUP_CLASS, groupOf } from "@/lib/groups";
import type { TypeCode } from "@/lib/types";

const FAN: { code: TypeCode; tilt: string; lift: string }[] = [
  { code: "INTJ", tilt: "-rotate-12", lift: "translate-y-3" },
  { code: "ENFP", tilt: "-rotate-4", lift: "" },
  { code: "ISTJ", tilt: "rotate-4", lift: "" },
  { code: "ESTP", tilt: "rotate-12", lift: "translate-y-3" },
];

function Card({ label, className }: { label: string; className: string }) {
  return (
    <div
      className={`flex h-24 w-18 items-end rounded-card p-2.5 text-lg font-extrabold text-surface shadow-card ${className}`}
    >
      {label}
    </div>
  );
}

export function FanCards() {
  return (
    <div aria-hidden className="flex justify-center py-2">
      {FAN.map(({ code, tilt, lift }, i) => (
        <div key={code} className={`${tilt} ${lift} ${i > 0 ? "-ml-3" : ""}`}>
          <div className="animate-sway" style={{ animationDelay: `${i * -0.7}s` }}>
            <Card label={code} className={GROUP_CLASS[groupOf(code)].bg} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function QuestionCard() {
  return (
    <div aria-hidden className="flex justify-center">
      <div className="flex h-24 w-18 -rotate-4 items-center justify-center rounded-card bg-primary text-4xl font-extrabold text-surface shadow-card">
        ?
      </div>
    </div>
  );
}

/** S-03 분석 중: 네 그룹 카드가 가운데로 모인다 */
export function GatherCards() {
  return (
    <div aria-hidden className="gather relative h-24 w-18">
      {FAN.map(({ code }) => (
        <div key={code} className="absolute inset-0">
          <Card label="??" className={GROUP_CLASS[groupOf(code)].bg} />
        </div>
      ))}
    </div>
  );
}
