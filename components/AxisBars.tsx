/**
 * 축별 성향 막대 (PRD F-08). 가운데(50%)에서 우세한 쪽으로 채운다. 점수 0이면 채우지 않고 "반반이에요".
 * 색만으로 정보를 주지 않도록 비율을 글자로 적고, 줄마다 스크린 리더용 문장을 둔다 (5.8).
 */
import { AXIS_LETTERS, LETTER_LABEL } from "@/lib/groups";
import { MAX_AXIS_SCORE, dominantPercent } from "@/lib/scoring";
import { AXES, type Scores } from "@/lib/types";

export function AxisBars({ scores, fillClass }: { scores: Scores; fillClass: string }) {
  return (
    <ul className="flex flex-col gap-4">
      {AXES.map((axis, i) => {
        const score = scores[i] ?? 0;
        const [first, second] = AXIS_LETTERS[axis];
        const firstWins = score >= 1;
        const tie = score === 0;
        const winner = firstWins ? first : second;
        const percent = dominantPercent(score);
        const firstPercent = firstWins ? percent : 100 - percent;
        const fill = `${(Math.abs(score) / MAX_AXIS_SCORE) * 100}%`;
        const labelClass = (wins: boolean) => (wins ? "font-bold text-ink" : "text-sub");

        return (
          <li key={axis}>
            <p className="sr-only">
              {`${LETTER_LABEL[first]} ${firstPercent}%, ${LETTER_LABEL[second]} ${100 - firstPercent}%`}
              {tie ? ", 반반이에요" : ""}
            </p>
            <div aria-hidden>
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className={labelClass(firstWins)}>{`${LETTER_LABEL[first]} ${first}`}</span>
                <span className="font-bold text-ink tabular-nums">
                  {tie ? "반반이에요" : `${LETTER_LABEL[winner]} ${percent}%`}
                </span>
                <span className={labelClass(!firstWins && !tie)}>
                  {`${second} ${LETTER_LABEL[second]}`}
                </span>
              </div>
              <div className="mt-1.5 flex h-3 overflow-hidden rounded-full bg-track">
                <div className="flex flex-1 justify-end">
                  {firstWins ? (
                    <div className={`h-full ${fillClass}`} style={{ width: fill }} />
                  ) : null}
                </div>
                <div className="w-0.5 bg-surface" />
                <div className="flex flex-1">
                  {!firstWins && !tie ? (
                    <div className={`h-full ${fillClass}`} style={{ width: fill }} />
                  ) : null}
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
