/** 진행 막대 (PRD F-03): 채움 = 현재 번호 ÷ 12, 길이 변화 300ms. */

export function ProgressBar({ current, total }: { current: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-valuetext={`${total}개 중 ${current}번째 질문`}
      className="h-2 flex-1 overflow-hidden rounded-full bg-track"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
        style={{ width: `${(current / total) * 100}%` }}
      />
    </div>
  );
}
