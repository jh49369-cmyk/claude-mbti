/** 기획서(PRD v1.1)의 수치를 한 곳에 모은 상수. 값을 바꾸면 PRD도 함께 고친다. */

export const QUESTION_COUNT = 12; // F-02 질문 12개
export const HALFWAY_QUESTION = 7; // F-03 7번째 질문에서 "절반 왔어요!"

export const SELECT_FEEDBACK_MS = 200; // F-02 고른 뒤 선택 표시 시간
export const TRANSITION_MS = 250; // F-02 다음 질문 전환
export const LETTER_STAGGER_MS = 120; // F-07 유형 코드 글자 사이 간격
export const TOAST_MS = 2000; // 5.3 토스트 표시 시간

export const ANALYZE_MIN_MS = 800; // S-03 분석 중 최소 시간
export const ANALYZE_MIN_REDUCED_MS = 500; // S-03 동작 줄이기 설정일 때
export const ANALYZE_MAX_MS = 1500; // S-03 기록이 늦어도 이 시간 뒤엔 넘어간다

export const PROGRESS_TTL_MS = 7 * 24 * 60 * 60 * 1000; // F-05 진행 기록 보관 7일
export const RECORD_RETRY_DELAY_MS = 2000; // F-12 기록 실패 후 재시도까지
export const CARD_TIMEOUT_MS = 5000; // F-09 이미지 생성 제한 시간

export const STATS_MIN_PARTICIPANTS = 30; // F-13 통계 공개 기준 인원
export const STATS_CACHE_SECONDS = 300; // F-13 통계 5분 캐시
export const CARD_CACHE_SECONDS = 31_536_000; // F-09 카드 이미지 1년 캐시

export const NEUTRAL_NOTICE_COUNT = 6; // F-08 "보통이에요" 6개 이상이면 안내

export const CARD_SIZE = { width: 1080, height: 1350 } as const; // F-09 4:5 카드
export const OG_SIZE = { width: 1200, height: 630 } as const; // F-15 링크 미리보기
