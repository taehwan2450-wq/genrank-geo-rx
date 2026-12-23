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
 * v14 동적 OG (1200×630 PNG)
 * - 기본(home): 내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기
 * - layout=room:     &preset=&name=&dims=
 * - layout=palette:  &cat=&items=&week=
 * - layout=item:     &name=&dims=&cat=&rank=
 */
export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const layout = sp.get("layout") ?? "home";
  const { sans, serif } = await loadFonts();

  let title = "내 원룸에 진짜 들어가?";
  let sub = "AI가 '원룸·소형'이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다. AI 추천 가전·가구를 내 원룸 치수에 놓아 문 열림 90°·60cm 통로·창문 가림을 2D 도면으로 판정.";
  let badge = clean(sp.get("badge"), "2026-11-29~12-20 · 3,496편 실측", 44);
  let chips = ["문 열림 90° 간섭", "최소 통로 60cm", "창문·콘센트 가림"];
  let foot = "출처: GenRank.com · 답변 원문 3,496편 실측 · 제조사 공식 스펙 16개";
  let caption = "내 방 치수에 놓아 보고 10초 판정";

  if (layout === "room") {
    const name = clean(sp.get("name"), "5평 원룸", 26);
    const dims = clean(sp.get("dims"), "300×480cm", 18);
    title = `${name} ${dims}`;
    sub = "AI 추천 가전·가구 2D 도면 간섭 판정 — 이 방 크기로 바로 열립니다";
    chips = ["현관문 90cm 기준", "문 열림 90° 부채꼴", "현관→중앙 통로 60cm"];
    foot = "내 원룸에 진짜 들어가? · 방 프리셋 페이지";
    caption = `${name} 평면도`;
  } else if (layout === "palette") {
    const cat = clean(sp.get("cat"), "대형 가전", 24);
    const items = clean(sp.get("items"), "AI 추천 항목", 90);
    const week = clean(sp.get("week"), "2026-52주", 16);
    title = `${cat} AI 추천`;
    sub = items;
    badge = `${week} · GenRank API v2`;
    chips = ["GenRank 실제 순위", "대표 규격 cm", "문 열림·배면 여유"];
    foot = `GenRank ${cat} 주간 순위 실측 · 내 원룸에 진짜 들어가?`;
    caption = `${cat} 팔레트`;
  } else if (layout === "item") {
    const name = clean(sp.get("name"), "LG B182W13", 36);
    const dims = clean(sp.get("dims"), "55.5×58.5×140cm", 24);
    const cat = clean(sp.get("cat"), "대형 가전", 20);
    const rank = clean(sp.get("rank"), "13위", 10);
    title = name;
    sub = `${dims} · ${cat} GenRank ${rank} · AI 추천 항목 규격 카드`;
    chips = ["대표 규격 출처 표기", "문 열림 여유", "배면 방열 여유"];
    foot = "내 원룸에 진짜 들어가? · 항목 규격 카드";
    caption = "항목 규격 카드";
  } else {
    const t = sp.get("title");
    const s = sp.get("sub");
    if (t) title = clean(t, title, 60);
    if (s) sub = clean(s, sub, 110);
  }

  const titleSize = title.length > 26 ? "46px" : title.length > 16 ? "56px" : "66px";
  const subSize = sub.length > 62 ? "21px" : sub.length > 40 ? "24px" : "28px";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#F7F5EF",
          color: "#181A1B",
          fontFamily: "NotoSansKR",
          position: "relative",
        }}
      >
        {/* 상단 바 */}
        <div style={{ height: "64px", backgroundColor: "#181A1B", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 48px" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: "21px", color: "#F7F5EF", fontWeight: 500 }}>
            <div style={{ width: "34px", height: "34px", border: "1.5px solid #F7F5EF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", marginRight: "14px" }}>
              R14
            </div>
            내 원룸에 진짜 들어가?
          </div>
          <div style={{ display: "flex", fontSize: "15px", color: "#C9C6BC" }}>GenRank 2027 · 참가번호 0197</div>
        </div>

        {/* 본문 */}
        <div style={{ flex: 1, display: "flex", flexDirection: "row", padding: "34px 48px 26px", gap: "28px" }}>
          {/* 왼쪽 텍스트 */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: "0" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", marginBottom: "16px" }}>
                <div style={{ display: "flex", backgroundColor: "#0F6E6E", color: "#FFFFFF", fontSize: "18px", fontWeight: 500, padding: "7px 14px", marginRight: "10px" }}>
                  {badge}
                </div>
                <div style={{ display: "flex", border: "1.5px solid #181A1B", fontSize: "16px", fontWeight: 500, padding: "7px 12px" }}>2D 도면 간섭 판정기</div>
              </div>
              <div style={{ display: "flex", fontFamily: "NotoSerifKR", fontSize: titleSize, fontWeight: 700, lineHeight: 1.08, letterSpacing: "-1.5px", color: "#101112" }}>
                {title}
              </div>
              <div style={{ display: "flex", marginTop: "14px", fontSize: subSize, lineHeight: 1.3, color: "#3A3A36", fontWeight: 500, maxWidth: "640px" }}>
                {sub}
              </div>
              <div style={{ display: "flex", marginTop: "20px", gap: "8px" }}>
                {chips.map((c) => (
                  <div key={c} style={{ display: "flex", border: "1.5px solid #181A1B", backgroundColor: "#FFFDF8", fontSize: "17px", fontWeight: 500, padding: "7px 11px" }}>
                    {c}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "2.5px solid #181A1B", paddingTop: "14px" }}>
              <div style={{ display: "flex", fontSize: "15px", color: "#3A3A36", fontWeight: 500, maxWidth: "520px" }}>{foot}</div>
              <div style={{ display: "flex", fontSize: "15px", color: "#6B6A63" }}>genrank-geo-rx.vercel.app</div>
            </div>
          </div>

          {/* 오른쪽 미니 도면 */}
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ display: "flex", width: "346px", height: "462px", backgroundColor: "#FCFAF4", border: "5px solid #181A1B", position: "relative" }}>
              {/* 모눈 대용 선 */}
              <div style={{ position: "absolute", left: "0px", top: "115px", width: "336px", height: "1px", backgroundColor: "#181A1B", opacity: 0.12 }} />
              <div style={{ position: "absolute", left: "0px", top: "230px", width: "336px", height: "1px", backgroundColor: "#181A1B", opacity: 0.12 }} />
              <div style={{ position: "absolute", left: "0px", top: "345px", width: "336px", height: "1px", backgroundColor: "#181A1B", opacity: 0.12 }} />
              <div style={{ position: "absolute", left: "112px", top: "0px", width: "1px", height: "452px", backgroundColor: "#181A1B", opacity: 0.12 }} />
              <div style={{ position: "absolute", left: "224px", top: "0px", width: "1px", height: "452px", backgroundColor: "#181A1B", opacity: 0.12 }} />

              {/* 냉장고 (문 열림 여유) */}
              <div style={{ position: "absolute", left: "18px", top: "20px", width: "62px", height: "74px", backgroundColor: "#FFFDF8", border: "2.5px solid #181A1B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 500 }}>
                냉장고
              </div>
              <div style={{ position: "absolute", left: "18px", top: "94px", width: "62px", height: "58px", border: "1.5px dashed #8A5A00", backgroundColor: "#F6EEDC" }} />

              {/* 세탁건조기 */}
              <div style={{ position: "absolute", left: "18px", top: "164px", width: "70px", height: "62px", backgroundColor: "#FFFDF8", border: "2.5px solid #181A1B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 500 }}>
                세탁기
              </div>

              {/* 매트리스 + 간섭 */}
              <div style={{ position: "absolute", right: "16px", top: "24px", width: "104px", height: "188px", backgroundColor: "#FFFDF8", border: "2.5px solid #181A1B", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 500 }}>
                매트리스
              </div>

              {/* 겹침 간섭 박스 */}
              <div style={{ position: "absolute", right: "16px", bottom: "92px", width: "96px", height: "58px", backgroundColor: "#F7E3E0", border: "2.5px solid #C4342D", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: 500, color: "#C4342D" }}>
                간섭 · 겹침
              </div>

              {/* 현관문 + 90° 호 */}
              <div style={{ position: "absolute", left: "118px", bottom: "-6px", width: "74px", height: "9px", backgroundColor: "#F7F5EF" }} />
              <div style={{ position: "absolute", left: "118px", bottom: "0px", width: "92px", height: "92px", borderTop: "2.5px dashed #0F6E6E", borderRight: "2.5px dashed #0F6E6E", borderTopRightRadius: "100%", backgroundColor: "#E7F1EF" }} />
              <div style={{ position: "absolute", left: "116px", bottom: "-2px", width: "3px", height: "96px", backgroundColor: "#181A1B" }} />
              <div style={{ position: "absolute", left: "118px", bottom: "6px", fontSize: "11px", color: "#0F6E6E", fontWeight: 500 }}>현관문 90cm</div>

              {/* 판정 도장 */}
              <div style={{ position: "absolute", right: "14px", bottom: "18px", border: "2.5px solid #0F6E6E", color: "#0F6E6E", backgroundColor: "#E7F1EF", padding: "6px 10px", fontSize: "15px", fontWeight: 500 }}>
                통과: 입주 가능
              </div>
            </div>
            <div style={{ display: "flex", fontSize: "13px", color: "#6B6A63", marginTop: "8px" }}>{caption} · 300×480cm</div>
          </div>
        </div>
        <div style={{ position: "absolute", right: "48px", top: "93px", width: "14px", height: "14px", backgroundColor: "#C4342D" }} />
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
