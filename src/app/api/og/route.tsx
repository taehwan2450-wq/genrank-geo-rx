import { readFile } from "node:fs/promises";
import path from "node:path";
import type { NextRequest } from "next/server";
import { ImageResponse } from "next/og";

let fontCache: { sans: ArrayBuffer; serif: ArrayBuffer } | null = null;

async function loadFonts(): Promise<{ sans: ArrayBuffer; serif: ArrayBuffer }> {
  if (!fontCache) {
    const dir = path.join(process.cwd(), "public", "fonts");
    const [sans, serif] = await Promise.all([
      readFile(path.join(dir, "noto-sans-kr-og.ttf")),
      readFile(path.join(dir, "noto-serif-kr-og.ttf")),
    ]);
    fontCache = {
      sans: sans.buffer.slice(sans.byteOffset, sans.byteOffset + sans.byteLength) as ArrayBuffer,
      serif: serif.buffer.slice(serif.byteOffset, serif.byteOffset + serif.byteLength) as ArrayBuffer,
    };
  }
  return fontCache;
}

function clean(value: string | null, fallback: string, max: number): string {
  const text = (value ?? "").replace(/\s+/g, " ").trim();
  return (text || fallback).slice(0, max);
}

function formatViews(v: number | null): string {
  if (v === null || Number.isNaN(v)) return "–";
  return `${v.toLocaleString("ko-KR")}회`;
}

function gapText(g: number | null): string {
  if (g === null || Number.isNaN(g)) return "위키 집계 제외";
  if (g > 0) return `격차 +${g}계단 · AI 과대 추천`;
  if (g < 0) return `격차 −${Math.abs(g)}계단 · AI가 놓친 보석`;
  return "격차 0계단 · 균형";
}

/**
 * 동적 OG 이미지 (1200×630 PNG).
 * - layout=bubble: 「AI 거품 판독기」 결과 카드 — AI 순위 vs 위키 30일 조회수(대중 순위) 정면 대조.
 *   예: /api/og?layout=bubble&cat=트로트&entity=송가인&ai=1&pub=13&views=1439&gap=12&week=2026-52주&from=2026-11-22&to=2026-12-21
 * - 기본 레이아웃: title·sub·badge·kicker·foot 범용 카드.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const layout = sp.get("layout");
  const { sans, serif } = await loadFonts();

  if (layout === "bubble") {
    const cat = clean(sp.get("cat"), "업종", 24);
    const entity = clean(sp.get("entity"), "항목", 30);
    const ai = clean(sp.get("ai"), "–", 4);
    const pub = clean(sp.get("pub"), "–", 4);
    const viewsRaw = sp.get("views");
    const views = viewsRaw !== null && viewsRaw !== "" && !Number.isNaN(Number(viewsRaw)) ? formatViews(Number(viewsRaw)) : "–";
    const gapRaw = sp.get("gap");
    const gap = gapRaw !== null && gapRaw !== "" && !Number.isNaN(Number(gapRaw)) ? Number(gapRaw) : null;
    const week = clean(sp.get("week"), "측정 주차", 16);
    const from = clean(sp.get("from"), "–", 12);
    const to = clean(sp.get("to"), "–", 12);
    const isBubble = gap !== null && gap > 0;
    const isGem = gap !== null && gap < 0;
    const accent = isGem ? "#1d4ed8" : "#b3261e";
    const accentSoft = isGem ? "#dbe4fb" : "#f6dcd8";
    const label = isGem ? "AI가 놓친 보석 (저평가)" : isBubble ? "AI 거품 (과대 추천)" : "사람들 vs AI 대조";
    const entitySize = entity.length > 16 ? "64px" : "84px";

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#f2eee4",
            color: "#1c1917",
            fontFamily: "NotoSansKR",
            position: "relative",
          }}
        >
          <div style={{ height: "62px", backgroundColor: "#1c1917", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: "21px", color: "#f5f5f4", fontWeight: 700 }}>
              <div style={{ width: "32px", height: "32px", border: "1.5px solid #e7e5e4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginRight: "12px" }}>
                BD
              </div>
              AI 거품 판독기
            </div>
            <div style={{ display: "flex", fontSize: "15px", color: "#d6d3d1" }}>사람들(한국어 위키 30일) vs AI 6곳 · GenRank 2027</div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "32px 48px 30px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: "12px" }}>
                <div style={{ display: "flex", backgroundColor: accent, color: "#ffffff", fontSize: "19px", fontWeight: 700, padding: "7px 16px", marginRight: "12px" }}>{label}</div>
                <div style={{ display: "flex", border: "1.5px solid #1c1917", fontSize: "17px", fontWeight: 700, padding: "7px 14px" }}>{cat}</div>
                <div style={{ display: "flex", fontSize: "15px", color: "#57534e", marginLeft: "14px" }}>측정 {week}</div>
              </div>
              <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: entitySize, fontWeight: 700, lineHeight: 1.05, letterSpacing: "-2px", color: "#0c0a09" }}>{entity}</div>
              <div style={{ display: "flex", alignItems: "center", marginTop: "20px" }}>
                <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#fbf9f3", border: "1.5px solid #1c1917", padding: "16px 22px", marginRight: "16px", minWidth: "260px" }}>
                  <div style={{ display: "flex", fontSize: "16px", color: "#57534e", fontWeight: 700 }}>AI 6곳 추천 순위 (GenRank)</div>
                  <div style={{ display: "flex", fontSize: "52px", fontWeight: 700, lineHeight: 1.1, marginTop: "4px" }}>{ai}위</div>
                </div>
                <div style={{ display: "flex", fontSize: "30px", color: "#78716c", marginRight: "16px" }}>vs</div>
                <div style={{ display: "flex", flexDirection: "column", backgroundColor: accentSoft, border: `1.5px solid ${accent}`, padding: "16px 22px", minWidth: "360px" }}>
                  <div style={{ display: "flex", fontSize: "16px", color: "#44403c", fontWeight: 700 }}>
                    한국어 위키백과 30일 조회수 · 대중 {pub}위
                  </div>
                  <div style={{ display: "flex", fontSize: "52px", fontWeight: 700, lineHeight: 1.1, marginTop: "4px", color: accent }}>{views}</div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2.5px solid #1c1917", paddingTop: "14px" }}>
              <div style={{ display: "flex", fontSize: "22px", fontWeight: 700, color: accent }}>{gapText(gap)}</div>
              <div style={{ display: "flex", fontSize: "15px", color: "#57534e" }}>
                위키 {from} ~ {to} · 출처 GenRank.com × Wikimedia Pageviews
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", right: "48px", top: "98px", width: "14px", height: "14px", backgroundColor: accent }} />
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          { name: "NotoSansKR", data: sans, weight: 500, style: "normal" },
          { name: "NotoSerifKR", data: serif, weight: 700, style: "normal" },
        ],
        headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, immutable" },
      },
    );
  }

  /* v11: 업종별 동적 OG — AI 1위 vs 사람들(위키 30일 조회수) 1위 */
  if (layout === "category") {
    const cat = clean(sp.get("cat"), "업종", 24);
    const aiName = clean(sp.get("aiName"), "AI 1위", 30);
    const topName = clean(sp.get("topName"), "조회수 1위", 30);
    const aiViews = clean(sp.get("aiViews"), "–", 12);
    const topViews = clean(sp.get("topViews"), "–", 12);
    const ratio = clean(sp.get("ratio"), "–", 8);
    const topAiRank = clean(sp.get("topAiRank"), "–", 4);
    const gapRaw = sp.get("gap");
    const gap = gapRaw !== null && gapRaw !== "" && !Number.isNaN(Number(gapRaw)) ? Number(gapRaw) : null;
    const week = clean(sp.get("week"), "측정 주차", 16);
    const from = clean(sp.get("from"), "–", 12);
    const to = clean(sp.get("to"), "–", 12);
    const accent = gap !== null && gap < 0 ? "#1d4ed8" : "#b3261e";
    const accentSoft = gap !== null && gap < 0 ? "#dbe4fb" : "#f6dcd8";

    return new ImageResponse(
      (
        <div
          style={{
            width: "1200px",
            height: "630px",
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#f2eee4",
            color: "#1c1917",
            fontFamily: "NotoSansKR",
            position: "relative",
          }}
        >
          <div style={{ height: "62px", backgroundColor: "#1c1917", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: "21px", color: "#f5f5f4", fontWeight: 700 }}>
              <div style={{ width: "32px", height: "32px", border: "1.5px solid #e7e5e4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", marginRight: "12px" }}>
                BD
              </div>
              AI 거품 판독기 · 발행 전 10초 팩트 영수증
            </div>
            <div style={{ display: "flex", fontSize: "15px", color: "#d6d3d1" }}>GenRank 2027 · 0197</div>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "30px 48px 28px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: "14px" }}>
                <div style={{ display: "flex", backgroundColor: accent, color: "#ffffff", fontSize: "19px", fontWeight: 700, padding: "7px 16px", marginRight: "12px" }}>오늘의 뉴스감 · 업종 1위 대조</div>
                <div style={{ display: "flex", border: "1.5px solid #1c1917", fontSize: "18px", fontWeight: 700, padding: "7px 14px" }}>{cat}</div>
                <div style={{ display: "flex", fontSize: "15px", color: "#57534e", marginLeft: "14px" }}>측정 {week}</div>
              </div>
              <div style={{ display: "flex", alignItems: "stretch", marginTop: "4px" }}>
                <div style={{ display: "flex", flexDirection: "column", backgroundColor: "#fbf9f3", border: "1.5px solid #1c1917", padding: "16px 22px", width: "480px" }}>
                  <div style={{ display: "flex", fontSize: "16px", color: "#57534e", fontWeight: 700 }}>AI 6곳 1위 · GenRank</div>
                  <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: "44px", fontWeight: 700, lineHeight: 1.1, marginTop: "6px" }}>{aiName}</div>
                  <div style={{ display: "flex", fontSize: "24px", fontWeight: 700, marginTop: "8px" }}>위키 30일 {aiViews}회</div>
                </div>
                <div style={{ display: "flex", fontSize: "30px", color: "#78716c", alignItems: "center", padding: "0 18px" }}>vs</div>
                <div style={{ display: "flex", flexDirection: "column", backgroundColor: accentSoft, border: `1.5px solid ${accent}`, padding: "16px 22px", width: "520px" }}>
                  <div style={{ display: "flex", fontSize: "16px", color: "#44403c", fontWeight: 700 }}>사람들 1위 · 한국어 위키백과 30일 조회수 (AI {topAiRank}위)</div>
                  <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: "44px", fontWeight: 700, lineHeight: 1.1, marginTop: "6px", color: accent }}>{topName}</div>
                  <div style={{ display: "flex", fontSize: "24px", fontWeight: 700, marginTop: "8px", color: accent }}>{topViews}회 · {ratio}배</div>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2.5px solid #1c1917", paddingTop: "14px" }}>
              <div style={{ display: "flex", fontSize: "22px", fontWeight: 700, color: accent }}>{gapText(gap)}</div>
              <div style={{ display: "flex", fontSize: "15px", color: "#57534e" }}>
                위키 {from} ~ {to} · 출처 GenRank.com × Wikimedia Pageviews
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", right: "48px", top: "98px", width: "14px", height: "14px", backgroundColor: accent }} />
        </div>
      ),
      {
        width: 1200,
        height: 630,
        fonts: [
          { name: "NotoSansKR", data: sans, weight: 500, style: "normal" },
          { name: "NotoSerifKR", data: serif, weight: 700, style: "normal" },
        ],
        headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, immutable" },
      },
    );
  }

  /* 기본 범용 레이아웃 */
  const title = clean(sp.get("title"), "AI 거품 판독기 — 사람들(위키백과) vs AI 6곳", 96);
  const sub = clean(sp.get("sub"), "한국어 위키백과 최근 30일 실제 조회수와 GenRank AI 6곳 추천 순위를 정면 대조", 120);
  const badge = clean(sp.get("badge"), "GenRank API v2 × Wikimedia Pageviews API", 48);
  const foot = clean(sp.get("foot"), "데이터 출처: GenRank.com · Wikimedia Pageviews API", 90);
  const kicker = clean(sp.get("kicker"), "AI 거품 판독기 · GenRank 공모전 0197", 56);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#f2eee4",
          color: "#1c1917",
          fontFamily: "NotoSansKR",
          position: "relative",
        }}
      >
        <div style={{ height: "64px", backgroundColor: "#1c1917", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: "22px", color: "#f5f5f4", fontWeight: 700 }}>
            <div style={{ width: "34px", height: "34px", border: "1.5px solid #e7e5e4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px", marginRight: "14px" }}>
              BD
            </div>
            AI 거품 판독기
          </div>
          <div style={{ display: "flex", fontSize: "16px", color: "#d6d3d1" }}>{kicker}</div>
        </div>
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "44px 48px 36px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", marginBottom: "22px" }}>
              <div style={{ display: "flex", backgroundColor: "#b3261e", color: "#ffffff", fontSize: "21px", fontWeight: 700, padding: "8px 18px", marginRight: "14px" }}>{badge}</div>
              <div style={{ display: "flex", border: "1.5px solid #1c1917", fontSize: "17px", fontWeight: 500, padding: "8px 14px" }}>종이·잉크 에디토리얼 · GenRank 공모전 0197</div>
            </div>
            <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: title.length > 46 ? "50px" : "62px", fontWeight: 700, lineHeight: 1.18, letterSpacing: "-1.5px", color: "#0c0a09", maxWidth: "1080px" }}>{title}</div>
            <div style={{ display: "flex", marginTop: "20px", fontSize: "23px", lineHeight: 1.45, color: "#44403c", maxWidth: "1060px" }}>{sub}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2.5px solid #1c1917", paddingTop: "18px" }}>
            <div style={{ display: "flex", fontSize: "19px", fontWeight: 700 }}>{foot}</div>
            <div style={{ display: "flex", fontSize: "18px", color: "#78716c" }}>genrank-geo-rx.vercel.app</div>
          </div>
        </div>
        <div style={{ position: "absolute", right: "48px", top: "104px", width: "16px", height: "16px", backgroundColor: "#b3261e" }} />
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: "NotoSansKR", data: sans, weight: 500, style: "normal" },
        { name: "NotoSerifKR", data: serif, weight: 700, style: "normal" },
      ],
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400, immutable" },
    },
  );
}
