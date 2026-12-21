import type { Metadata } from "next";
import Link from "next/link";
import { ogImageMeta } from "@/lib/og";

const TOKENS = [
  { name: "--paper", hex: "#f2eee4", use: "본문 배경 · 따뜻한 미색 종이" },
  { name: "--paper-deep", hex: "#e9e3d4", use: "구분선·보조 표면" },
  { name: "--ink", hex: "#1c1917", use: "헤더 바·제목·잉크 테두리 · themeColor" },
  { name: "--accent", hex: "#c2410c", use: "주황 강조 한 점 · CTA · 배지" },
  { name: "card", hex: "#fbf9f3", use: "카드 표면 · 그림자 없음 · 1px 잉크 테두리" },
  { name: "rule", hex: "rgba(28,25,23,.16)", use: ".card 테두리 · ink-rule 2px" },
  { name: "emerald", hex: "#047857", use: "패치 후 상승·정답 표시" },
  { name: "rose", hex: "#be123c", use: "누락·오답·오류 안내" },
];

const BREAKPOINTS = [
  { name: "mobile", width: "390×844", css: "기본값 (1단)", applied: "상태 바 4칸 한 줄 · 헤더 한 줄 · 입력 1열 · 카드 1열 · 보기 1열(44px+ 터치) · 표 가로 압축" },
  { name: "sm", width: "≥ 640px", css: "@media (min-width: 640px)", applied: "헤더 한 줄 · 누가/언제 3열 · 보기 버튼 가로 여백 · 결과 카드 버튼 3열 · 스크롤바 얇게" },
  { name: "md", width: "≥ 768px", css: "@media (min-width: 768px)", applied: "상단 '역설 탐지기·작동 방식' 링크 · 첫 화면 퀴즈 카드 넓은 여백" },
  { name: "lg", width: "≥ 1024px", css: "@media (min-width: 1024px)", applied: "헤더 부제 표시 · AI 인용 쟁탈 실험실 2단 · 예시 결과 2열 · 상단 '내 초안 실험' 링크" },
  { name: "xl", width: "≥ 1280px", css: "@media (min-width: 1280px)", applied: "역설 카드 분수 칩 4열 · 상단 주간 변화 칩 · 데스크톱 1280×900 기준" },
];

/** v9 모바일 390×844 실측 (Playwright Chromium · 2026-12-22 · e2e6_out.json) */
const MOBILE_MEASURED = [
  { el: "기록 상태 바 #revisit-bar", value: "358×52px · 첫 화면 최상단 top 61px", rule: "4칸 한 줄 · 이번 주 새 문제 8개 · 연속 정답·최고 · 저장한 진단 · 지난주 대비 ▲7 ▼3 · 0건일 때 '첫 도전 시작 →'" },
  { el: "첫 화면 H1", value: "28.8px (1.8rem) · 2줄", rule: "세리프(Noto Serif KR·Nanum Myeongjo) · 주황 강조 한 구절" },
  { el: "퀴즈 카드 상단", value: "top 346px", rule: "첫 화면 844px 안 — 상태 바·H1·업종 탭 아래 바로" },
  { el: "업종 탭 터치 영역", value: "높이 44px × 4개", rule: "한 줄 가로 스크롤(min-h-11) · 활성 탭 먹색 반전" },
  { el: "질문 제목", value: "21px / 1.25", rule: "display-serif · break-keep · 데스크톱 25px" },
  { el: "보기 버튼 3개", value: "90 · 90 · 113px (최소 52px)", rule: "글자 14px · A/B/C 24px 사각 배지 · gap 8px · 최소 44px 터치" },
  { el: "보기 3개 끝", value: "837px < 844px", rule: "스크롤 없이 세 보기 모두 첫 화면 안에서 선택 가능" },
  { el: "다음 문제 · 1문장 패치 도전", value: "높이 44px", rule: "주 버튼 먹색 · 보조 버튼 주황 테두리 · active:translate-y-px" },
  { el: "결과 카드 버튼 3개", value: "높이 44px (296px 폭)", rule: "도전장 링크 복사 · 공유하기 · 결과 카드 이미지(/api/og) — 모바일 1열" },
  { el: "재측정 일정 .ics 버튼", value: "높이 44px · 160px", rule: "역설 탐지기 상단 캘린더 연동 바 · 다음 측정 주차 2026-53주 (2026-12-28 기준)" },
  { el: "가로 오버플로", value: "0px", rule: "홈 · 정답 공개 · 결과 카드 · 역설 · 도전장(/play/) · 빈 결과 · 오류 상태 전부" },
  { el: "데스크톱 1280×900", value: "카드 top 371px · 보기 52px · 보기 끝 689px", rule: "같은 활자·여백 토큰, 보기 3개가 스크롤 없이 첫 화면 안" },
];

export const metadata: Metadata = (() => {
  const title = "디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 모바일 실측 | GEO Patch Studio";
  const description =
    "GEO Patch Studio 디자인 토큰(--paper #f2eee4·--ink #1c1917·--accent #c2410c), 활자, 640/768/1024 반응형 규칙과 390×844 모바일 실측 치수(상태 바 52px·퀴즈 top 346px·버튼 44px+·오버플로 0), v9 실캡처.";
  const ogParams = {
    title: "디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 실측",
    sub: "색 변수 · 활자 · 640/768/1024 반응형 규칙 · 390×844 모바일 실측 치수와 v9 실캡처",
    badge: "Design tokens · v9",
    kicker: "GEO Patch Studio · 디자인 명세",
    foot: "종이·잉크 에디토리얼 · 그림자·그라데이션·이모지 아이콘 없음",
  };
  return {
    title,
    description,
    alternates: { canonical: "/design" },
    openGraph: { title, description, type: "website", locale: "ko_KR", url: "/design", images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title, description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
})();

const WIDE_SHOTS = [
  { src: "/screenshots/v9-desktop-first.png", file: "v9-desktop-first.png", label: "데스크톱 첫 화면 1280×900 — 상태 바 + 오늘의 AI 인용 블라인드 문장 게임" },
  { src: "/screenshots/v9-desktop-share.png", file: "v9-desktop-share.png", label: "결과 카드 — AI 인용 감별 점수 1/1 · 무작위 추측 대비 상위 33% · 도전장 링크" },
  { src: "/screenshots/v9-desktop-anomalies.png", file: "v9-desktop-anomalies.png", label: "실측 역설 탐지기 1280×900 — 캘린더 연동 .ics · 지도 검색 실용 액션" },
  { src: "/screenshots/v9-desktop-challenge.png", file: "v9-desktop-challenge.png", label: "친구가 보낸 도전장 /play/[key]/[slug] 1280×900 — 정적 생성 + 동적 OG" },
];

const MOBILE_SHOTS = [
  { src: "/screenshots/v9-mobile-first.png", file: "v9-mobile-first.png", label: "모바일 첫 화면 390×844 — 상태 바·퀴즈·보기 3개가 첫 화면 안(끝 837px)" },
  { src: "/screenshots/v9-mobile-reveal.png", file: "v9-mobile-reveal.png", label: "모바일 정답 공개 — 채널·도메인·측정 주차 전체 URL" },
  { src: "/screenshots/v9-mobile-share.png", file: "v9-mobile-share.png", label: "모바일 결과 카드 — 도전장 링크 복사·공유·PNG(/api/og)" },
  { src: "/screenshots/v9-mobile-anomaly.png", file: "v9-mobile-anomaly.png", label: "모바일 실측 역설 탐지기 — 재측정 .ics·지도 링크 3종" },
  { src: "/screenshots/v9-mobile-challenge.png", file: "v9-mobile-challenge.png", label: "모바일 도전장 페이지 — 친구가 보낸 3지선다" },
  { src: "/screenshots/v9-mobile-newwweek.png", file: "v9-mobile-newwweek.png", label: "모바일 새 측정 주차 배지 — 2026-51주 진단을 2026-52주로 다시 채점" },
];

const STATE_SHOTS = [
  { src: "/screenshots/v9-mobile-play-error.png", file: "v9-mobile-play-error.png", label: "오류 상태 — 업종 API 500 · role=alert · 다시 불러오기" },
  { src: "/screenshots/v9-mobile-empty.png", file: "v9-mobile-empty.png", label: "빈 결과 상태 — 퀴즈 카드 0개·역설 0개 안내" },
  { src: "/screenshots/v9-desktop-challenge-lab.png", file: "v9-desktop-challenge-lab.png", label: "퀴즈 → 1문장 패치 도전 실험실 1280×900" },
];

export default function DesignPage() {
  return (
    <div className="min-h-screen text-stone-900">
      <header className="no-print sticky top-0 z-30 border-b border-stone-900 bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5" aria-label="GEO Patch Studio 홈">
            <span className="flex h-8 w-8 items-center justify-center border border-stone-100/60 font-mono text-[11px] font-black text-stone-100">GP</span>
            <span className="leading-tight">
              <span className="display-serif block text-[15px] font-black tracking-tight text-stone-50">GEO Patch Studio</span>
              <span className="hidden text-[10px] font-medium text-stone-400 sm:block">디자인 시스템 명세 · GenRank 공모전 개발 트랙 0197</span>
            </span>
          </Link>
          <nav className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold text-stone-200">
            <Link href="/" className="underline decoration-orange-400 underline-offset-4 hover:text-orange-200">홈에서 오늘의 문제 풀기</Link>
            <a href="https://github.com/taehwan2450-wq/genrank-geo-rx/blob/main/src/app/globals.css" target="_blank" rel="noopener noreferrer" className="underline decoration-stone-600 underline-offset-4 hover:text-orange-200">
              globals.css ↗
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">Design system · 종이·잉크 에디토리얼 · v9</p>
        <h1 className="display-serif mt-2 text-3xl font-black leading-tight tracking-tight text-stone-950 sm:text-5xl">
          그림자·그라데이션·이모지 없이, <span className="text-orange-700">종이와 활자</span>로만 만든 화면
        </h1>
        <p className="mt-3 max-w-3xl break-keep text-sm leading-relaxed text-stone-700">
          따뜻한 미색 종이 바탕(<code className="font-mono text-[12px]">#f2eee4</code>), 먹색 헤더 바(<code className="font-mono text-[12px]">#1c1917</code>),
          주황 강조 한 점(<code className="font-mono text-[12px]">#c2410c</code>)만 씁니다. 카드는 그림자 대신 1px 잉크 테두리와 0.75rem 모서리를 쓰고,
          제목은 세리프(Noto Serif KR · Nanum Myeongjo), 본문은 Pretendard 계열 산세리프, 수치·코드는 모노스페이스로 구분합니다.
          이 페이지의 모든 색·브레이크포인트는 실제 <code className="font-mono text-[12px]">src/app/globals.css</code>와 Tailwind 클래스에 그대로 들어 있습니다.
          <b className="text-stone-900"> v9</b>에서는 390×844 휴대폰에서 상태 바·퀴즈 카드·보기 3개가 스크롤 없이 들어오도록 여백·활자·터치 영역(44px+)을 다시 맞췄고, 아래 표에 Playwright 실측값을 그대로 적었습니다.
        </p>

        <section className="mt-10" aria-labelledby="measured-title">
          <h2 id="measured-title" className="display-serif text-2xl font-black tracking-tight">v9 모바일 실측 치수 — 390×844 · 1280×900 (Playwright Chromium)</h2>
          <p className="mt-1 break-keep text-xs leading-relaxed text-stone-600">
            <code className="font-mono text-[11px]">projects/genrank-geo-rx-research/e2e6.mjs</code>가 실제 배포 빌드(<code className="font-mono text-[11px]">next start</code>)에서
            <code className="font-mono text-[11px]"> getBoundingClientRect()</code>·<code className="font-mono text-[11px]">getComputedStyle()</code>로 잰 값입니다(2026-12-22 · <code className="font-mono text-[11px]">e2e6_out.json</code>).
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-stone-900 font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500">
                  <th className="py-2 pr-3">요소</th>
                  <th className="py-2 pr-3">실측값</th>
                  <th className="py-2">규칙</th>
                </tr>
              </thead>
              <tbody>
                {MOBILE_MEASURED.map((row) => (
                  <tr key={row.el} className="border-b border-stone-200 align-top">
                    <td className="py-2 pr-3 font-bold text-stone-900">{row.el}</td>
                    <td className="py-2 pr-3 whitespace-nowrap font-mono text-[11px] font-bold text-orange-800">{row.value}</td>
                    <td className="py-2 text-stone-600">{row.rule}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="tokens-title">
          <h2 id="tokens-title" className="display-serif text-2xl font-black tracking-tight">색 변수 (CSS custom properties)</h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-stone-900 font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500">
                  <th className="py-2 pr-3">변수</th>
                  <th className="py-2 pr-3">색</th>
                  <th className="py-2 pr-3">HEX</th>
                  <th className="py-2">쓰임</th>
                </tr>
              </thead>
              <tbody>
                {TOKENS.map((token) => (
                  <tr key={token.name} className="border-b border-stone-200">
                    <td className="py-2 pr-3 font-mono font-bold text-stone-900">{token.name}</td>
                    <td className="py-2 pr-3">
                      <span className="inline-block h-5 w-10 border border-stone-400 align-middle" style={{ backgroundColor: token.hex }} />
                    </td>
                    <td className="py-2 pr-3 font-mono text-stone-700">{token.hex}</td>
                    <td className="py-2 text-stone-600">{token.use}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <pre className="mt-4 overflow-x-auto rounded-lg border border-stone-300 bg-[#fbf9f3] p-4 font-mono text-[11px] leading-relaxed text-stone-700">{`:root {
  --paper: #f2eee4;      /* 미색 종이 바탕 */
  --paper-deep: #e9e3d4;
  --ink: #1c1917;        /* 먹색 헤더 바 · themeColor */
  --accent: #c2410c;     /* 주황 강조 한 점 */
  --foreground: #1c1917;
}
body { background-color: var(--paper); word-break: keep-all; overflow-wrap: anywhere; }
.card { border-radius: 0.75rem; border: 1px solid rgb(28 25 23 / 0.16); background-color: #fbf9f3; box-shadow: none; }
.ink-rule { border-top: 2px solid var(--ink); }
.display-serif { font-family: "Nanum Myeongjo", "Noto Serif KR", Georgia, serif; }`}</pre>
        </section>

        <section className="mt-10" aria-labelledby="bp-title">
          <h2 id="bp-title" className="display-serif text-2xl font-black tracking-tight">모바일 · 반응형 브레이크포인트</h2>
          <p className="mt-1 break-keep text-xs leading-relaxed text-stone-600">
            <code className="font-mono text-[11px]">src/app/layout.tsx</code>의 viewport 설정(<code className="font-mono text-[11px]">width=device-width, initialScale=1, themeColor=#1c1917, colorScheme=light</code>)과
            Tailwind <code className="font-mono text-[11px]">sm·md·lg</code> 클래스, <code className="font-mono text-[11px]">globals.css</code>의 <code className="font-mono text-[11px]">@media</code> 규칙으로 동작합니다.
            390×844에서 가로 오버플로 0(실측 <code className="font-mono text-[11px]">scrollWidth - innerWidth = 0</code>)이며, 보기·탭·버튼의 터치 영역은 최소 44px입니다.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b-2 border-stone-900 font-mono text-[10px] uppercase tracking-[0.12em] text-stone-500">
                  <th className="py-2 pr-3">이름</th>
                  <th className="py-2 pr-3">화면 폭</th>
                  <th className="py-2 pr-3">CSS</th>
                  <th className="py-2">적용</th>
                </tr>
              </thead>
              <tbody>
                {BREAKPOINTS.map((bp) => (
                  <tr key={bp.name} className="border-b border-stone-200">
                    <td className="py-2 pr-3 font-mono font-bold text-stone-900">{bp.name}</td>
                    <td className="py-2 pr-3 font-mono text-stone-700">{bp.width}</td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-stone-700">{bp.css}</td>
                    <td className="py-2 text-stone-600">{bp.applied}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-10" aria-labelledby="shots-title">
          <h2 id="shots-title" className="display-serif text-2xl font-black tracking-tight">실제 화면 — 데스크톱 1280×900 · 모바일 390×844 (v9 실캡처)</h2>
          <p className="mt-1 text-xs text-stone-600">
            Playwright(Chromium)로 배포 빌드에서 캡처한 실제 화면입니다. 같은 원본이 저장소 <code className="font-mono text-[11px]">docs/screenshots/</code>와 <code className="font-mono text-[11px]">public/screenshots/</code>에 있습니다.
          </p>

          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            {WIDE_SHOTS.map((shot) => (
              <figure key={shot.src} className="card overflow-hidden">
                <figcaption className="flex items-center justify-between gap-2 border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-stone-500">
                  <span>{shot.label}</span>
                  <span className="shrink-0 normal-case">{shot.file}</span>
                </figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.src} alt={`${shot.label} — ${shot.file}`} width={1280} height={900} className="h-auto w-full" />
              </figure>
            ))}
          </div>

          <h3 className="display-serif mt-8 text-xl font-black tracking-tight">모바일 390×844 실캡처 6종</h3>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {MOBILE_SHOTS.map((shot) => (
              <figure key={shot.src} className="card overflow-hidden">
                <figcaption className="border-b border-stone-200 px-2 py-1.5 font-mono text-[9px] font-bold leading-snug text-stone-500">{shot.label}</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.src} alt={`${shot.label} — ${shot.file}`} width={390} height={844} className="h-auto w-full" />
              </figure>
            ))}
          </div>

          <h3 className="display-serif mt-8 text-xl font-black tracking-tight">오류 · 빈 결과 · 실험실 상태</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {STATE_SHOTS.map((shot) => (
              <figure key={shot.src} className="card overflow-hidden">
                <figcaption className="border-b border-stone-200 px-2 py-1.5 font-mono text-[9px] font-bold leading-snug text-stone-500">{shot.label}</figcaption>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.src} alt={`${shot.label} — ${shot.file}`} width={390} height={844} className="h-auto w-full" />
              </figure>
            ))}
          </div>

          <p className="mt-3 break-keep text-[11px] leading-relaxed text-stone-600">
            v9 첫 화면은 상태 바 아래 <b className="text-stone-800">오늘의 AI 인용 블라인드 문장 게임</b> 카드가 바로 보이도록 했습니다(데스크톱 1280×900: 카드 상단 371px·보기 끝 689px, 모바일 390×844: 카드 상단 346px·보기 3개 끝 837px). 실험실은 데스크톱(<code className="font-mono">lg</code>)에서 왼쪽 편집기 + 오른쪽 인용 프리뷰 2단, 모바일에서는 1단으로 쌓입니다.
            도전장 페이지(<code className="font-mono">/play/[key]/[slug]</code>)는 같은 종이·잉크 카드로 3지선다를 다시 풀고 결과 카드를 친구에게 보낼 수 있고, 질문별 <code className="font-mono">generateMetadata</code>·동적 OG 이미지(<code className="font-mono">/api/og</code>)가 붙습니다.
          </p>
        </section>

        <p className="mt-10 border-t border-stone-300 pt-4 text-[11px] leading-relaxed text-stone-500">
          데이터 출처: GenRank.com · 본 페이지는 GEO Patch Studio(GenRank 공모전 개발 트랙 0197)의 디자인 명세입니다.{" "}
          <Link href="/" className="font-bold text-orange-800 underline decoration-orange-300 underline-offset-2">홈으로</Link>
        </p>
      </main>
    </div>
  );
}
