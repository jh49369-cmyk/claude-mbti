import "server-only";
/**
 * 결과 카드(F-09, 5.4)와 링크 미리보기 이미지(F-15)를 그린다.
 * 이미지 렌더러는 CSS 변수를 못 쓰므로 lib/groups.ts의 HEX 값을 쓴다.
 * 렌더러 규칙: 자식이 둘 이상인 요소는 display: flex가 있어야 한다.
 */
import { ImageResponse } from "next/og";
import { CARD_CACHE_SECONDS, CARD_SIZE, OG_SIZE } from "@/lib/constants";
import { getTypeProfile } from "@/lib/profiles";
import { AXIS_LETTERS, GROUP_HEX, LETTER_LABEL, PALETTE, groupOf } from "@/lib/groups";
import { MAX_AXIS_SCORE, dominantPercent } from "@/lib/scoring";
import { SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";
import { AXES, type Axis, type Scores, type TypeCode } from "@/lib/types";
import { loadCardFonts } from "@/server/card/fonts";

function AxisRow({ axis, score, color }: { axis: Axis; score: number; color: string }) {
  const [first, second] = AXIS_LETTERS[axis];
  const tie = score === 0;
  const firstWins = score >= 1;
  const fill = `${(Math.abs(score) / MAX_AXIS_SCORE) * 100}%`;
  const winner = firstWins ? first : second;
  const label = (wins: boolean) => ({
    display: "flex",
    width: 140,
    fontSize: 30,
    fontWeight: wins ? 800 : 400,
    color: wins ? color : PALETTE.sub,
  });

  return (
    <div style={{ display: "flex", alignItems: "center", width: "100%" }}>
      <div style={label(firstWins)}>{`${LETTER_LABEL[first]} ${first}`}</div>
      <div
        style={{
          display: "flex",
          flex: 1,
          height: 24,
          borderRadius: 12,
          overflow: "hidden",
          backgroundColor: PALETTE.track,
        }}
      >
        <div style={{ display: "flex", flex: 1, justifyContent: "flex-end" }}>
          {firstWins ? (
            <div style={{ width: fill, height: "100%", backgroundColor: color }} />
          ) : null}
        </div>
        <div style={{ width: 4, height: "100%", backgroundColor: PALETTE.surface }} />
        <div style={{ display: "flex", flex: 1 }}>
          {!firstWins && !tie ? (
            <div style={{ width: fill, height: "100%", backgroundColor: color }} />
          ) : null}
        </div>
      </div>
      <div style={{ ...label(!firstWins && !tie), justifyContent: "flex-end" }}>
        {`${second} ${LETTER_LABEL[second]}`}
      </div>
      <div
        style={{
          display: "flex",
          width: 160,
          justifyContent: "flex-end",
          fontSize: 30,
          fontWeight: 700,
          color: PALETTE.ink,
        }}
      >
        {tie ? "반반" : `${LETTER_LABEL[winner]} ${dominantPercent(score)}%`}
      </div>
    </div>
  );
}

/** 결과 카드 1080×1350. scores가 없으면(둘러보기) 성향 막대를 뺀다. */
export async function renderCard(type: TypeCode, scores: Scores | null): Promise<ImageResponse> {
  const profile = getTypeProfile(type);
  const { strong, soft } = GROUP_HEX[groupOf(type)];
  const host = new URL(siteUrl()).host;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        padding: 64,
        backgroundColor: soft,
        fontFamily: "Pretendard",
      }}
    >
      <div style={{ display: "flex", fontSize: 32, fontWeight: 700, color: PALETTE.sub }}>
        {`${SITE_NAME} · 나의 성격 유형`}
      </div>
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          alignItems: "center",
          marginTop: 36,
          padding: "72px 64px 56px",
          borderRadius: 48,
          backgroundColor: PALETTE.surface,
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 220,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: 8,
            color: strong,
          }}
        >
          {type}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 28,
            fontSize: 72,
            fontWeight: 700,
            color: PALETTE.ink,
          }}
        >
          {profile.alias}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            maxWidth: 820,
            textAlign: "center",
            fontSize: 40,
            lineHeight: 1.4,
            color: PALETTE.sub,
          }}
        >
          {profile.summary}
        </div>
        {scores ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "100%",
              marginTop: 56,
              gap: 26,
            }}
          >
            {AXES.map((axis, i) => (
              <AxisRow key={axis} axis={axis} score={scores[i] ?? 0} color={strong} />
            ))}
          </div>
        ) : null}
        <div style={{ display: "flex", marginTop: "auto", gap: 16 }}>
          {profile.keywords.map((keyword) => (
            <div
              key={keyword}
              style={{
                display: "flex",
                padding: "12px 28px",
                borderRadius: 999,
                backgroundColor: soft,
                fontSize: 32,
                fontWeight: 700,
                color: strong,
              }}
            >
              {`#${keyword}`}
            </div>
          ))}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 32,
          fontSize: 34,
          color: PALETTE.ink,
        }}
      >
        <div style={{ display: "flex", fontWeight: 700 }}>나도 해 보기 →</div>
        <div style={{ display: "flex" }}>{host}</div>
      </div>
    </div>,
    {
      ...CARD_SIZE,
      fonts: await loadCardFonts(),
      headers: { "Cache-Control": `public, max-age=${CARD_CACHE_SECONDS}, immutable` },
    },
  );
}

/** 결과 페이지 링크 미리보기 1200×630 (F-15) */
export async function renderTypeOg(type: TypeCode): Promise<ImageResponse> {
  const profile = getTypeProfile(type);
  const { strong, soft } = GROUP_HEX[groupOf(type)];
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        padding: 48,
        backgroundColor: soft,
        fontFamily: "Pretendard",
      }}
    >
      <div
        style={{
          display: "flex",
          flex: 1,
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 72px",
          borderRadius: 40,
          backgroundColor: PALETTE.surface,
        }}
      >
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: PALETTE.sub }}>
          {`${SITE_NAME} · 12개 질문으로 알아보는 내 성격 유형`}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 24,
            fontSize: 180,
            fontWeight: 800,
            lineHeight: 1,
            letterSpacing: 6,
            color: strong,
          }}
        >
          {type}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontSize: 60,
            fontWeight: 700,
            color: PALETTE.ink,
          }}
        >
          {profile.alias}
        </div>
        <div style={{ display: "flex", marginTop: 12, fontSize: 30, color: PALETTE.sub }}>
          {profile.summary}
        </div>
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadCardFonts() },
  );
}

const FAN: { code: TypeCode; rotate: number }[] = [
  { code: "INTJ", rotate: -10 },
  { code: "ENFP", rotate: -3 },
  { code: "ISTJ", rotate: 4 },
  { code: "ESTP", rotate: 11 },
];

/** 시작 화면 링크 미리보기 1200×630 (F-15) */
export async function renderSiteOg(): Promise<ImageResponse> {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        padding: "0 80px",
        backgroundColor: PALETTE.bg,
        fontFamily: "Pretendard",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", fontSize: 88, fontWeight: 800, color: PALETTE.ink }}>
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", marginTop: 20, fontSize: 40, color: PALETTE.sub }}>
          {SITE_TAGLINE}
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 36,
            fontSize: 30,
            fontWeight: 700,
            color: PALETTE.primary,
          }}
        >
          16가지 성격 유형 중 나는 어디에 가까울까?
        </div>
      </div>
      <div style={{ display: "flex", width: 500, height: 320, position: "relative" }}>
        {FAN.map(({ code, rotate }, i) => (
          <div
            key={code}
            style={{
              position: "absolute",
              left: i * 108,
              top: 40,
              width: 160,
              height: 230,
              display: "flex",
              alignItems: "flex-end",
              padding: 18,
              borderRadius: 24,
              transform: `rotate(${rotate}deg)`,
              backgroundColor: GROUP_HEX[groupOf(code)].strong,
              color: PALETTE.surface,
              fontSize: 36,
              fontWeight: 800,
            }}
          >
            {code}
          </div>
        ))}
      </div>
    </div>,
    { ...OG_SIZE, fonts: await loadCardFonts() },
  );
}
