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
 * door-check 동적 OG (1200×630 PNG)
 * 기본 문구는 「기사님이 그냥 돌아갔습니다」.
 * ?kicker=&title=&sub=&meta= 로 페이지마다 다른 제목·부제·상단 라벨·하단 문구를 그린다.
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const { sans, serif } = await loadFonts();

  const kicker = clean(sp.get("kicker"), "가전 반입 · 문 통과 판정", 44);
  const title = clean(sp.get("title"), "기사님이 그냥 돌아갔습니다", 52);
  const sub = clean(
    sp.get("sub"),
    "AI가 추천한 가전, 우리 집 문은 통과할까요? 현관문·복도·방문 폭 세 개만 넣으면 평면도 위에서 막히는 곳과 모자란 cm를 알려 줍니다.",
    140,
  );
  const meta = clean(sp.get("meta"), "출처: GenRank.com · 답변 원문 3,496편 실측 · 제조사 공식 규격", 90);

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#1557d6",
          color: "#ffffff",
          fontFamily: "NotoSansKR",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", padding: "48px 64px 0", flex: 1 }}>
          <div style={{ display: "flex", fontSize: "24px", fontWeight: 700, opacity: 0.92, letterSpacing: "0.2px" }}>{kicker}</div>
          <div
            style={{
              display: "flex",
              fontFamily: "NotoSerifKR",
              fontSize: title.length > 30 ? "60px" : "72px",
              fontWeight: 700,
              lineHeight: 1.14,
              letterSpacing: "-1px",
              marginTop: "10px",
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", marginTop: "16px", fontSize: "26px", lineHeight: 1.4, maxWidth: "1010px" }}>{sub}</div>
          <div style={{ display: "flex", marginTop: "24px", gap: "10px", flexWrap: "wrap" }}>
            {["현관문 · 복도 · 방문", "모자란 cm 계산", "주문 전에 보낼 메모 복사"].map((c) => (
              <div
                key={c}
                style={{
                  display: "flex",
                  backgroundColor: "#ffffff",
                  color: "#10131c",
                  fontSize: "20px",
                  fontWeight: 700,
                  padding: "8px 14px",
                  borderRadius: "4px",
                }}
              >
                {c}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: "22px", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                display: "flex",
                backgroundColor: "#ff4a2e",
                color: "#1a0500",
                fontSize: "24px",
                fontWeight: 700,
                padding: "10px 18px",
                borderRadius: "4px",
              }}
            >
              방문에서 1cm 걸려요
            </div>
            <div style={{ display: "flex", fontSize: "19px" }}>AI 답변 3,496편 중 통로·문 폭·반입 표현은 17편뿐</div>
          </div>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#0f45ad",
            padding: "18px 64px",
            fontSize: "18px",
          }}
        >
          <div style={{ display: "flex" }}>{meta}</div>
          <div style={{ display: "flex" }}>genrank-geo-rx.vercel.app</div>
        </div>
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
