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
  { name: "emerald", hex: "#047857", use: "패치 후 상승·통과 표시" },
  { name: "rose", hex: "#be123c", use: "누락·오류 안내" },
];

const BREAKPOINTS = [
  { name: "mobile", width: "390×844", css: "기본값 (1단)", applied: "헤더 세로 쌓임 · 입력 1열 · 카드 1열 · 표 가로 압축" },
  { name: "sm", width: "≥ 640px", css: "@media (min-width: 640px)", applied: "헤더 한 줄 · 누가/언제 3열 · 버튼 가로 배치 · 스크롤바 얇게" },
  { name: "md", width: "≥ 768px", css: "@media (min-width: 768px)", applied: "상단 '역설 탐지기·작동 방식' 링크 · 첫 화면 퀴즈 카드 넓은 여백" },
  { name: "lg", width: "≥ 1024px", css: "@media (min-width: 1024px)", applied: "AI 인용 쟁탈 실험실 2단 · 예시 결과 2열 · 상단 '내 초안 실험' 링크" },
  { name: "xl", width: "≥ 1280px", css: "@media (min-width: 1280px)", applied: "역설 카드 분수 칩 4열 · 상단 주간 변화 칩 · 데스크톱 1280×900 기준" },
];

export const metadata: Metadata = (() => {
  const title = "디자인 시스템 — 종이·잉크 에디토리얼 | GEO Patch Studio";
  const description =
    "GEO Patch Studio의 디자인 토큰(--paper #f2eee4 · --ink #1c1917 · --accent #c2410c), 활자, 640/768/1024px 반응형 규칙과 390×844·1280×900 실측 스크린샷(블라인드 퀴즈·역설 탐지기·실험실)을 정리한 명세입니다.";
  const ogParams = {
    title: "디자인 시스템 — 종이·잉크 에디토리얼",
    sub: "색 변수 · 활자 · 640/768/1024 반응형 규칙 · 390×844 모바일 실측 스크린샷",
    badge: "Design tokens",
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
            <Link href="/" className="underline decoration-orange-400 underline-offset-4 hover:text-orange-200">홈에서 내 초안 채점</Link>
            <a href="https://github.com/taehwan2450-wq/genrank-geo-rx/blob/main/src/app/globals.css" target="_blank" rel="noopener noreferrer" className="underline decoration-stone-600 underline-offset-4 hover:text-orange-200">
              globals.css ↗
            </a>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:px-6 sm:pt-12">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-orange-700">Design system · 종이·잉크 에디토리얼</p>
        <h1 className="display-serif mt-2 text-3xl font-black leading-tight tracking-tight text-stone-950 sm:text-5xl">
          그림자·그라데이션·이모지 없이, <span className="text-orange-700">종이와 활자</span>로만 만든 화면
        </h1>
        <p className="mt-3 max-w-3xl break-keep text-sm leading-relaxed text-stone-700">
          따뜻한 미색 종이 바탕(<code className="font-mono text-[12px]">#f2eee4</code>), 먹색 헤더 바(<code className="font-mono text-[12px]">#1c1917</code>),
          주황 강조 한 점(<code className="font-mono text-[12px]">#c2410c</code>)만 씁니다. 카드는 그림자 대신 1px 잉크 테두리와 0.75rem 모서리를 쓰고,
          제목은 세리프(Noto Serif KR · Nanum Myeongjo), 본문은 Pretendard 계열 산세리프, 수치·코드는 모노스페이스로 구분합니다.
          이 페이지의 모든 색·브레이크포인트는 실제 <code className="font-mono text-[12px]">src/app/globals.css</code>와 Tailwind 클래스에 그대로 들어 있습니다.
        </p>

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
            390×844에서 가로 오버플로 0(실측 <code className="font-mono text-[11px]">scrollWidth - innerWidth = 0</code>)입니다.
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
          <pre className="mt-4 overflow-x-auto rounded-lg border border-stone-300 bg-[#fbf9f3] p-4 font-mono text-[11px] leading-relaxed text-stone-700">{`/* globals.css — 모바일 기본(1단) + @media 규칙 */
@media (min-width: 640px) { * { scrollbar-width: thin; scrollbar-color: rgb(168 162 158) transparent; } }
@media (max-width: 480px) { h1 { letter-spacing: -0.02em; } .card { border-radius: 0.625rem; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
/* 컴포넌트: header flex-col sm:flex-row · hero grid lg:grid-cols-[1.25fr_0.75fr] · 예시 결과 lg:grid-cols-2 */`}</pre>
        </section>

        <section className="mt-10" aria-labelledby="shots-title">
          <h2 id="shots-title" className="display-serif text-2xl font-black tracking-tight">실제 화면 — 데스크톱 1280×900 · 모바일 390×844</h2>
          <p className="mt-1 text-xs text-stone-600">Playwright(Chromium)로 배포 빌드에서 캡처한 실제 화면입니다. 같은 원본이 저장소 <code className="font-mono text-[11px]">docs/screenshots/</code>에 있습니다.</p>
          <div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,0.6fr)]">
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                데스크톱 홈 1280×900 <span>docs/screenshots/home.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/home.png" alt="GEO Patch Studio 데스크톱 홈 화면 1280×900 — AI가 실제로 인용한 문장, 맞혀 보세요 블라인드 퀴즈 첫 화면" width={1280} height={900} className="h-auto w-full" />
            </figure>
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-1">
              {[
                { src: "/screenshots/v8-mobile-quiz.png", label: "모바일 첫 화면 블라인드 퀴즈 390×844", file: "v8-mobile-quiz.png" },
                { src: "/screenshots/v8-mobile-reveal.png", label: "모바일 정답 공개·근거 원문", file: "v8-mobile-reveal.png" },
                { src: "/screenshots/v8-mobile-anomaly.png", label: "모바일 실측 역설 탐지기", file: "v8-mobile-anomaly.png" },
                { src: "/screenshots/mobile-lab.png", label: "모바일 AI 인용 쟁탈 실험실", file: "mobile-lab.png" },
              ].map((shot) => (
                <figure key={shot.src} className="card overflow-hidden">
                  <figcaption className="border-b border-stone-200 px-2 py-1.5 font-mono text-[9px] font-bold text-stone-500">{shot.label}</figcaption>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shot.src} alt={`${shot.label} — ${shot.file}`} width={390} height={844} className="h-auto w-full" />
                </figure>
              ))}
            </div>
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                정답 공개 + 근거 원문 1280×900 <span>docs/screenshots/v8-desktop-reveal.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/v8-desktop-reveal.png" alt="AI 인용 블라인드 퀴즈 정답 공개 — 채널·출처 도메인·근거 원문 발췌·GenRank 질문 링크" width={1280} height={900} className="h-auto w-full" />
            </figure>
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                2026-52주 실측 역설 탐지기 1280×900 <span>docs/screenshots/v8-desktop-anomalies.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/v8-desktop-anomalies.png" alt="실측 역설 탐지기 — 무주공산·공식 사이트 실종·채널 불일치 역설 3종과 분자/분모" width={1280} height={900} className="h-auto w-full" />
            </figure>
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                퀴즈 → 1문장 패치 도전 실험실 1280×900 <span>docs/screenshots/v8-desktop-challenge-lab.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/v8-desktop-challenge-lab.png" alt="퀴즈에서 고른 질문을 고정한 1문장 쟁탈 실험실 — 블록 토글·JSON-LD·체크리스트·일정·공유 링크 내보내기" width={1280} height={900} className="h-auto w-full" />
            </figure>
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                AI 인용 쟁탈 실험실 (전부 켠 상태) 1280×900 <span>docs/screenshots/lab.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/lab.png" alt="AI 인용 쟁탈 실험실 — 왼쪽 인용 쟁탈 블록 5개 토글, 오른쪽 AI 답변 인용 프리뷰 1280×900" width={1280} height={900} className="h-auto w-full" />
            </figure>
            <figure className="card overflow-hidden">
              <figcaption className="flex items-center justify-between border-b border-stone-200 px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-stone-500">
                경쟁사 인용 역설계 1:1 대조표 1280×900 <span>docs/screenshots/competitor-reverse.png</span>
              </figcaption>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/screenshots/competitor-reverse.png" alt="경쟁사 인용 역설계 — 1위 서울대학교치과병원 vs 내 초안 1:1 대조표 1280×900" width={1280} height={900} className="h-auto w-full" />
            </figure>
          </div>
          <p className="mt-2 break-keep text-[11px] leading-relaxed text-stone-600">
            v8 첫 화면은 짧은 H1 + 1줄 부제 아래 <b className="text-stone-800">AI 인용 블라인드 퀴즈 카드</b>가 바로 보이도록 했습니다(데스크톱 1280×900: 카드 상단 256px, 모바일 390×844: 카드 상단 354px·3개 보기 버튼 끝 741px로 스크롤 없이 전체 선택 가능). 실험실은 데스크톱(<code className="font-mono">lg</code>)에서 왼쪽 편집기 + 오른쪽 인용 프리뷰 2단(<code className="font-mono">grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]</code>), 모바일에서는 1단으로 쌓입니다.
            역설계 대조표는 <code className="font-mono">min-w-[720px]</code> 표를 <code className="font-mono">overflow-x-auto</code> 컨테이너 안에서 가로 스크롤하며, 페이지 전체 가로 오버플로는 0입니다.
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
