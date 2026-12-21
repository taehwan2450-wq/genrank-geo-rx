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

/**
 * 동적 OG 이미지 (1200×630 PNG) — 페이지/분석 결과마다 제목·점수·측정 주차를 그대로 그려 미리보기 카드로 쓴다.
 * 예: /api/og?title=미소플러스치과%20AI%20인용%20패치%20리포트&badge=28점%20→%20100점&sub=...&foot=...
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const title = clean(sp.get("title"), "GEO Patch Studio", 96);
  const sub = clean(sp.get("sub"), "내 글·홈페이지 AI 인용 패치 스튜디오", 120);
  const badge = clean(sp.get("badge"), "GenRank 공개 API v2 · 한국어 인덱스", 48);
  const foot = clean(sp.get("foot"), "데이터 출처: GenRank.com · 측정 주차 2026-52주", 90);
  const kicker = clean(sp.get("kicker"), "GEO Patch Studio · 발행 직전 3분", 56);

  const { sans, serif } = await loadFonts();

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
        {/* 먹색 상단 바 */}
        <div style={{ height: "64px", backgroundColor: "#1c1917", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: "22px", color: "#f5f5f4", fontWeight: 700, letterSpacing: "-0.5px" }}>
            <div style={{ width: "34px", height: "34px", border: "1.5px solid #e7e5e4", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "15px", marginRight: "14px", fontFamily: "NotoSansKR" }}>
              GP
            </div>
            GEO Patch Studio
          </div>
          <div style={{ display: "flex", fontSize: "16px", color: "#d6d3d1" }}>{kicker}</div>
        </div>

        {/* 본문 */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "44px 48px 36px" }}>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", alignItems: "center", marginBottom: "22px" }}>
              <div style={{ display: "flex", backgroundColor: "#c2410c", color: "#ffffff", fontSize: "21px", fontWeight: 700, padding: "8px 18px", marginRight: "14px" }}>
                {badge}
              </div>
              <div style={{ display: "flex", border: "1.5px solid #1c1917", fontSize: "17px", fontWeight: 500, padding: "8px 14px", color: "#1c1917" }}>
                종이·잉크 에디토리얼 · GenRank 공모전 0197
              </div>
            </div>
            <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: title.length > 46 ? "50px" : "62px", fontWeight: 700, lineHeight: 1.18, letterSpacing: "-1.5px", color: "#0c0a09", maxWidth: "1080px" }}>
              {title}
            </div>
            <div style={{ display: "flex", marginTop: "20px", fontSize: "23px", lineHeight: 1.45, color: "#44403c", maxWidth: "1060px" }}>
              {sub}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2.5px solid #1c1917", paddingTop: "18px" }}>
            <div style={{ display: "flex", fontSize: "19px", fontWeight: 700, color: "#1c1917" }}>{foot}</div>
            <div style={{ display: "flex", fontSize: "18px", color: "#78716c" }}>genrank-geo-rx.vercel.app</div>
          </div>
        </div>

        {/* 주황 강조 한 점 */}
        <div style={{ position: "absolute", right: "48px", top: "104px", width: "16px", height: "16px", backgroundColor: "#c2410c" }} />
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
