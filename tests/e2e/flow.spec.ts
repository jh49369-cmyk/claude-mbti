/**
 * PRD 4.2~4.4 플로우. API는 page.route()로 가짜 응답을 줘서 DB 없이 돈다.
 * 모바일(375×667)과 PC(1280×800) 두 프로젝트에서 모두 실행된다 (playwright.config.ts).
 */
import { expect, test, type Page } from "@playwright/test";
import { buildStatsPayload } from "@/lib/stats";
import { TYPE_CODES } from "@/lib/types";

type Counts = Record<string, number>;

async function mockApis(
  page: Page,
  options: { stats?: Counts | "error"; record?: "ok" | "error" } = {},
) {
  const { stats = {}, record = "ok" } = options;
  const recorded: unknown[] = [];
  await page.route("**/api/results", async (route) => {
    recorded.push(route.request().postDataJSON());
    if (record === "error") await route.fulfill({ status: 500, json: { error: "unavailable" } });
    else await route.fulfill({ json: { type: "ESTJ", s: "2,2,2,2" } });
  });
  await page.route("**/api/stats", async (route) => {
    if (stats === "error") await route.fulfill({ status: 503, json: { error: "unavailable" } });
    else
      await route.fulfill({
        json: buildStatsPayload(stats, new Date("2026-12-19T05:05:00Z")),
      });
  });
  return recorded;
}

/** 한 질문에 답하고 다음 질문(또는 결과)으로 넘어갈 때까지 기다린다 */
async function answer(page: Page, label: string, current: number) {
  await expect(page.getByText(`Q${current}`, { exact: true })).toBeVisible();
  await page.getByRole("button", { name: label, exact: true }).click();
  if (current < 12) {
    await expect(page).toHaveURL(new RegExp(`/test\\?q=${current + 1}$`));
    await expect(page.getByText(`${current + 1} / 12`, { exact: true })).toBeVisible();
    await page.waitForTimeout(300); // 전환 중 입력 잠금(250ms)이 풀릴 때까지
  }
}

async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForLoadState("networkidle");
}

async function answerAll(page: Page, label: string, from = 1) {
  for (let q = from; q <= 12; q += 1) await answer(page, label, q);
}

test("시작부터 결과까지: 모두 '매우 그렇다'면 ESTJ, 뒤로 가면 시작 화면", async ({ page }) => {
  const recorded = await mockApis(page, { stats: { ESTJ: 50, ENFP: 100, INFP: 20 } });
  await open(page, "/");
  await expect(page.getByRole("heading", { name: /12개의 질문/ })).toBeVisible();
  await expect(page.getByText("공식 검사가 아닌 비공식 테스트예요")).toBeVisible();
  await expect(page.getByText("지금까지 170명이 참여했어요")).toBeVisible();

  await page.getByRole("button", { name: "테스트 시작하기" }).click();
  await expect(page).toHaveURL(/\/test\?q=1$/);
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuetext",
    "12개 중 1번째 질문",
  );

  await answerAll(page, "매우 그렇다");
  await expect(page.getByText("답변을 바탕으로 유형을 찾는 중…")).toBeVisible();
  await expect(page).toHaveURL(/\/result\/ESTJ\?s=2,2,2,2$/);
  await expect(page.getByText("당신의 유형은")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ESTJ");
  await expect(page.getByText("참여자 170명 중 29.4%가 ESTJ예요")).toBeVisible();
  await expect(page.getByText("16개 유형 중 2번째로 많아요")).toBeVisible();
  await expect(page.getByText("공식 MBTI® 검사가 아닌, 재미로 보는 테스트예요.")).toBeVisible();
  await expect(page.getByRole("button", { name: "결과 공유하기" }).first()).toBeVisible();

  expect(recorded).toHaveLength(1);
  expect(recorded[0]).toMatchObject({ answers: "111111111111", version: 1 });

  // 결과에서 뒤로 가면 끝낸 질문이 아니라 시작 화면 (PRD 5.2)
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "지난 결과 다시 보기 (ESTJ)" })).toBeVisible();
});

test("PC에서 숫자 키로 답한다", async ({ page, isMobile }) => {
  test.skip(isMobile, "키보드 입력은 PC에서만 확인");
  await mockApis(page);
  await page.goto("/test?q=1");
  for (let q = 1; q <= 12; q += 1) {
    await expect(page.getByText(`Q${q}`, { exact: true })).toBeVisible();
    await page.keyboard.press("1");
    if (q < 12) {
      await expect(page).toHaveURL(new RegExp(`q=${q + 1}$`));
      await page.waitForTimeout(300);
    }
  }
  await expect(page).toHaveURL(/\/result\/ESTJ\?s=2,2,2,2$/);
});

test("빠르게 두 번 눌러도 한 질문만 넘어간다", async ({ page }) => {
  await mockApis(page);
  await page.goto("/test?q=1");
  const button = page.getByRole("button", { name: "그렇다", exact: true });
  await button.click();
  await button.click({ force: true });
  await expect(page).toHaveURL(/q=2$/);
  await page.waitForTimeout(700);
  await expect(page).toHaveURL(/q=2$/);
});

test("이전 질문으로 돌아가 답을 바꾸면 바꾼 답으로 판정한다 (F-04)", async ({ page }) => {
  const recorded = await mockApis(page);
  await page.goto("/test?q=1");
  for (let q = 1; q <= 5; q += 1) await answer(page, "매우 그렇다", q);

  await page.getByRole("button", { name: "이전 질문" }).click();
  await expect(page).toHaveURL(/q=5$/);
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "이전 질문" }).click();
  await expect(page).toHaveURL(/q=4$/);
  await page.waitForTimeout(300);
  await page.goBack(); // 브라우저 뒤로 가기도 이전 질문
  await expect(page).toHaveURL(/q=3$/);
  await expect(page.getByRole("button", { name: "매우 그렇다" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  await answer(page, "전혀 아니다", 3); // T 쪽 문항을 반대로
  // 뒤의 답은 지우지 않는다
  await expect(page.getByRole("button", { name: "매우 그렇다" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await answerAll(page, "매우 그렇다", 4);
  await expect(page).toHaveURL(/\/result\/ESFJ\?s=2,2,-2,2$/);
  expect(recorded[0]).toMatchObject({ answers: "115111111111" });
});

test("중간에 나갔다 오면 이어 하기를 묻는다 (F-05, M-01, M-02)", async ({ page }) => {
  await mockApis(page);
  await page.goto("/test?q=1");
  for (let q = 1; q <= 5; q += 1) await answer(page, "그렇다", q);

  // 새로고침해도 같은 질문
  await page.reload();
  await expect(page.getByText("6 / 12", { exact: true })).toBeVisible();

  // ✕ → 그만두기 확인. ESC는 계속하기
  await page.getByRole("button", { name: "테스트 그만두기" }).click();
  await expect(page.getByText("테스트를 그만둘까요?")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByText("테스트를 그만둘까요?")).toBeHidden();
  await page.getByRole("button", { name: "테스트 그만두기" }).click();
  await page.getByRole("button", { name: "그만두기", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.waitForLoadState("networkidle");

  await page.getByRole("button", { name: "테스트 시작하기" }).click();
  await expect(page.getByText("지난번에 5번 질문까지 답했어요. 이어서 할까요?")).toBeVisible();
  await page.getByRole("button", { name: "이어서 하기" }).click();
  await expect(page).toHaveURL(/q=6$/);
  await expect(page.getByText("6 / 12", { exact: true })).toBeVisible();
});

test("답하지 않은 질문으로 직접 들어오면 첫 미응답 질문으로 보낸다", async ({ page }) => {
  await mockApis(page);
  await page.goto("/test?q=8");
  await expect(page).toHaveURL(/q=1$/);
  await expect(page.getByText("1 / 12", { exact: true })).toBeVisible();
});

test("친구 결과 방식과 성향 막대 (F-08, F-11)", async ({ page }) => {
  await mockApis(page, { stats: { ENFP: 81, INTJ: 919 } });
  await open(page, "/result/ENFP?s=4,-2,-5,-1&utm_source=share");
  await expect(page.getByText("친구의 유형은")).toBeVisible();
  const bars = page.getByRole("region", { name: "친구의 성향" });
  await expect(bars.getByText("외향 83%, 내향 17%")).toBeAttached();
  await expect(bars.getByText("직관 67%", { exact: true })).toBeVisible();
  await expect(bars.getByText("감정 92%", { exact: true })).toBeVisible();
  await expect(bars.getByText("인식 58%", { exact: true })).toBeVisible();
  await expect(page.getByText("참여자의 8.1%가 이 유형이에요")).toBeVisible();
  await expect(page.getByRole("button", { name: "이미지로 저장" })).toHaveCount(0);

  await page.getByRole("button", { name: "나도 테스트하기" }).first().click();
  await expect(page).toHaveURL(/\/test\?q=1$/);
});

test("잘못된 점수는 막대를 숨기고 둘러보기 방식으로 보여 준다", async ({ page }) => {
  await mockApis(page);
  await page.goto("/result/ENFP?s=-3,-2,-5,-1");
  await expect(page.getByText("ENFP 유형은")).toBeVisible();
  await expect(page.getByRole("heading", { name: /성향/ })).toHaveCount(0);
  await page.goto("/result/ENFP?s=9,9,9,9");
  await expect(page.getByText("ENFP 유형은")).toBeVisible();
});

test("기록과 통계가 실패해도 결과는 보인다 (F-12, F-14)", async ({ page }) => {
  await mockApis(page, { stats: "error", record: "error" });
  await page.goto("/test?q=1");
  await answerAll(page, "전혀 아니다");
  await expect(page).toHaveURL(/\/result\/INFP\?s=-2,-2,-2,-2$/, { timeout: 15_000 });
  await expect(page.getByText("당신의 유형은")).toBeVisible();
  await expect(page.getByText("통계를 불러오지 못했어요")).toBeVisible();
  await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
});

test("통계 화면: 내 유형을 강조하고 정렬을 바꾼다 (F-13)", async ({ page }) => {
  const counts = Object.fromEntries(TYPE_CODES.map((code, i) => [code, (i + 1) * 10]));
  await mockApis(page, { stats: counts });
  await page.goto("/");
  await page.evaluate(() =>
    localStorage.setItem(
      "mbti-test:lastResult",
      JSON.stringify({ type: "ENFP", s: "4,-2,-5,-1", neutralCount: 0, completedAt: Date.now() }),
    ),
  );
  await open(page, "/stats");
  await expect(page.getByText("지금까지 1,360명이 참여했어요")).toBeVisible();
  await expect(page.getByText("마지막 갱신 14:05")).toBeVisible();
  await expect(page.getByRole("rowheader", { name: "ENFP 설렘 메이커 (내 유형)" })).toBeAttached();
  await expect(page.getByText("나", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "유형 순" }).click();
  await expect(page.getByRole("button", { name: "유형 순" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("통계 화면: 30명 미만이면 빈 상태 (F-13)", async ({ page }) => {
  await mockApis(page, { stats: { ENFP: 29 } });
  await page.goto("/stats");
  await expect(page.getByText(/아직 참여자가 30명이 안 돼서/)).toBeVisible();
});

test("통계 화면: 불러오지 못하면 다시 시도 (F-13)", async ({ page }) => {
  await mockApis(page, { stats: "error" });
  await page.goto("/stats");
  await expect(page.getByText("통계를 불러오지 못했어요")).toBeVisible();
  await expect(page.getByRole("button", { name: "다시 시도" })).toBeVisible();
});

test("없는 주소는 찾을 수 없음 화면 (S-08)", async ({ page }) => {
  await mockApis(page);
  const response = await page.goto("/result/ABCD");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "찾을 수 없는 페이지예요" })).toBeVisible();
  await expect(page.getByRole("link", { name: "테스트 하러 가기" })).toBeVisible();
});

test("모든 페이지 푸터에서 안내로 갈 수 있다 (F-16)", async ({ page }) => {
  await mockApis(page);
  await page.goto("/stats");
  await page.getByRole("link", { name: "안내" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { name: "개인정보 처리방침" })).toBeVisible();
  await expect(page.getByText("채용·진단 목적으로 쓰지 마세요", { exact: false })).toBeVisible();
});

test("375px 시작 화면에서 스크롤 없이 시작 버튼이 보인다 (F-01)", async ({ page, isMobile }) => {
  test.skip(!isMobile, "모바일 화면 기준");
  await mockApis(page);
  await page.goto("/");
  await expect(page.getByRole("button", { name: "테스트 시작하기" })).toBeInViewport({ ratio: 1 });
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBeLessThanOrEqual(375);
});
