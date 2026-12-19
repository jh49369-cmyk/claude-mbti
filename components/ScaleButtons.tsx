/**
 * 5점 척도 버튼 (PRD S-02, F-02). 위에서부터 매우 그렇다 → 전혀 아니다.
 * 진술문을 이름으로 하는 role="group"으로 묶고, 고른 버튼에 aria-pressed. 숫자(1~5 키)는 PC에서만 보인다.
 */
import { Check } from "lucide-react";
import type { ScaleOption } from "@/lib/content";
import type { AnswerValue } from "@/lib/types";

type ScaleButtonsProps = {
  options: readonly ScaleOption[];
  selected: AnswerValue | null;
  labelledBy: string;
  onSelect: (value: AnswerValue) => void;
};

export function ScaleButtons({ options, selected, labelledBy, onSelect }: ScaleButtonsProps) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="flex flex-col gap-2">
      {options.map((option, index) => {
        const isSelected = option.value === selected;
        const isEnd = index === 0 || index === options.length - 1;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(option.value)}
            className={`flex h-14 items-center gap-3 rounded-btn px-4 text-left text-choice transition duration-100 active:scale-98 ${
              isEnd ? "font-bold" : "font-medium"
            } ${
              isSelected
                ? "border-2 border-primary bg-primary-soft"
                : "border-[1.5px] border-line bg-surface hover:border-primary"
            }`}
          >
            <span aria-hidden className="hidden w-4 text-caption font-bold text-sub lg:inline">
              {option.value}
            </span>
            <span className="flex-1">{option.label}</span>
            {isSelected ? (
              <Check aria-hidden size={22} strokeWidth={2.25} className="text-primary" />
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
