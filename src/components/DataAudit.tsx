import { AUDIT, AUDIT_SOURCE_LINE, GENRANK_KO_URL } from "@/lib/answer-audit";

const Q_FRIDGE = "https://www.genrank.com/ko-kr/q/home-appliances-major-best-refrigerator";
const Q_AIRCON = "https://www.genrank.com/ko-kr/q/home-appliances-major-transactional-air-conditioner";
const Q_ROBOT = "https://www.genrank.com/ko-kr/q/home-vacuums-best-robot-vacuum";

const LINK_BY_KEY: Record<string, string> = {
  unit: Q_FRIDGE,
  dimword: Q_FRIDGE,
  dimnum: Q_FRIDGE,
  inst: Q_ROBOT,
  small: Q_FRIDGE,
  small_nounit: Q_FRIDGE,
  small_nodim: Q_FRIDGE,
  wonroom: Q_FRIDGE,
  wonroom_nounit: Q_FRIDGE,
  unit_noinst: Q_ROBOT,
  inst_nounit: Q_ROBOT,
};

const LINK_BY_KEYWORD: Record<string, string> = {
  "문 열림·도어 반경": Q_ROBOT,
  "전면 여유": Q_ROBOT,
  "통로 폭": Q_FRIDGE,
  "방열 공간": Q_FRIDGE,
  "배면 간격": Q_FRIDGE,
  "설치 공간": Q_AIRCON,
  "콘센트 위치": Q_FRIDGE,
};

function shortUrl(url: string): string {
  return url.replace(/^https:\/\//, "");
}

function QLink({ url }: { url: string }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="genrank-mini break-all font-mono text-[9.5px] font-bold leading-snug">
      {shortUrl(url)} ↗
    </a>
  );
}

function num(n: number): string {
  return n.toLocaleString("en-US");
}

function pct1(n: number): string {
  return n.toFixed(1);
}

export function DataAudit() {
  const h = AUDIT.headline;
  const bestModel = [...AUDIT.models].sort((a, b) => b.smallNoUnitPct - a.smallNoUnitPct)[0];
  const worstModel = [...AUDIT.models].sort((a, b) => a.smallNoUnitPct - b.smallNoUnitPct)[0];
  const kw = (label: string) => AUDIT.spaceKeywords.find((k) => k.label === label);

  return (
    <section
      id="audit"
      data-testid="data-audit"
      aria-label="데이터 실측 — AI 답변 원문 3,496편"
      className="mx-auto w-full max-w-[1080px] scroll-mt-12 px-3 pb-8 sm:px-5"
    >
      <div className="border-2 border-[#141413] bg-[#FBF9F3]">
        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 border-b border-[#141413]/25 bg-[#141413] px-2.5 py-1.5 text-[#F7F5EF]">
          <h2 className="text-[15px] font-black tracking-tight sm:text-[17px]">데이터 실측 — AI 답변 원문 {num(AUDIT.meta.answersOk)}편</h2>
          <span className="font-mono text-[10px] text-[#C9C6BC]">
            {AUDIT_SOURCE_LINE} · {AUDIT.meta.questions}개 질문 · {AUDIT.meta.periodStart}~{AUDIT.meta.periodEnd.slice(5)} (4주)
          </span>
        </header>

        <div className="px-2.5 pb-3 pt-2.5 sm:px-3.5">
          <p className="max-w-4xl break-keep text-[12px] leading-relaxed text-[#2A2A27] sm:text-[13px]">
            GenRank API v2 <code className="font-mono text-[11px] font-bold">{AUDIT.meta.apiEndpoint}</code> 응답 원문{" "}
            <strong>{num(AUDIT.meta.answersTotal)}편 중 정상 {num(AUDIT.meta.answersOk)}편</strong>(빈 응답 {AUDIT.meta.answersEmpty}편)을{" "}
            <code className="font-mono text-[11px]">cm·mm·㎝·㎜·센티·밀리</code> 수치, 설치 공간 키워드 8종, &apos;원룸·소형·콤팩트·슬림·좁은&apos; 표현 정규식으로 전수 집계했습니다.
            숫자 옆 <code className="font-mono text-[11px]">genrank.com/ko-kr/q/{"{slug}"}</code> 링크는 해당 질문의 GenRank 원문 페이지입니다. 출처:{" "}
            <a href={GENRANK_KO_URL} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
              GenRank.com
            </a>
          </p>

          {/* 한 줄 발견 */}
          <div data-testid="audit-headline" className="mt-2 border-l-4 border-[#0F766E] bg-[#FFFDF8] px-2.5 py-2">
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.06em] text-[#0F766E]">한 줄 발견</p>
            <p className="mt-0.5 break-keep text-[16px] font-black leading-snug sm:text-[21px]">{h.text}</p>
            <p className="mt-1 break-keep font-mono text-[10.5px] leading-snug text-[#2A2A27]">
              &apos;원룸&apos; 단어가 있는 답변 <strong>{num(h.wonroom)}편</strong> 중 <strong className="text-[#0F766E]">{num(h.wonroomNoUnit)}편({pct1(h.wonroomNoUnitPct)}%)</strong>도 cm/mm 수치 0
              · 치수 수치가 있는 답변은 전체 <strong>{num(h.unit)}편({pct1(h.unitPct)}%)</strong>
              <span className="block sm:inline">
                {" "}
                · 원문: <QLink url={Q_FRIDGE} />
              </span>
            </p>
          </div>

          {/* ① 전체 집계 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">① 전체 {num(h.n)}편 집계 — 항목별 편수·비율</h3>
          <div className="audit-wrap">
            <table data-testid="audit-metrics-table" className="audit-table min-w-[560px]">
              <caption className="sr-only">AI 답변 원문 {num(h.n)}편 항목별 편수와 비율</caption>
              <thead>
                <tr>
                  <th scope="col">항목</th>
                  <th scope="col" className="num">편수</th>
                  <th scope="col" className="num">비율</th>
                  <th scope="col">원문</th>
                </tr>
              </thead>
              <tbody>
                {AUDIT.metrics.map((m) => (
                  <tr key={m.key} className={m.emph ? "emph" : undefined}>
                    <td className={`break-keep ${m.emph ? "strong" : ""}`}>{m.label}</td>
                    <td className={`num ${m.emph ? "strong" : ""}`}>{num(m.count)}</td>
                    <td className={`num ${m.emph ? "strong teal" : ""}`}>
                      {pct1(m.pct)}%{m.note ? <span className="subnote">{m.note}</span> : null}
                    </td>
                    <td>
                      <QLink url={LINK_BY_KEY[m.key] ?? Q_FRIDGE} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ② 설치 공간 키워드 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">② 설치 공간 키워드 8종 — 언급한 답변 편수 (전체 {num(h.n)}편 중)</h3>
          <div className="audit-wrap">
            <table data-testid="audit-space-table" className="audit-table min-w-[520px]">
              <caption className="sr-only">설치 공간 키워드별 언급 편수</caption>
              <thead>
                <tr>
                  <th scope="col">키워드</th>
                  <th scope="col" className="num">편수</th>
                  <th scope="col" className="num">비율</th>
                  <th scope="col">원문</th>
                </tr>
              </thead>
              <tbody>
                {AUDIT.spaceKeywords.map((k) => (
                  <tr key={k.label}>
                    <td className="strong">{k.label}</td>
                    <td className="num">{num(k.count)}</td>
                    <td className="num">{pct1(k.pct)}%</td>
                    <td>
                      <QLink url={LINK_BY_KEYWORD[k.label] ?? Q_ROBOT} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 break-keep font-mono text-[10px] leading-snug text-[#5F5E58]">
            문 열림·도어 반경 {kw("문 열림·도어 반경")?.count}편 · 방열 {kw("방열 공간")?.count}편 · 배면 간격 {kw("배면 간격")?.count}편 · 통로 폭 {kw("통로 폭")?.count}편 · 전면 여유{" "}
            {kw("전면 여유")?.count}편 — 강한 간섭 키워드 5종을 말한 답변은 합쳐도 전체의 3.7%입니다.
          </p>

          {/* ③ 개별 질문 스포트라이트 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">③ 개별 질문 스포트라이트 — 3개 전수 주(12-06·13·20) 18편 기준</h3>
          <div className="audit-wrap">
            <table data-testid="audit-spotlight-table" className="audit-table min-w-[700px]">
              <caption className="sr-only">개별 질문별 18편 중 cm/mm 수치가 있는 답변 편수</caption>
              <thead>
                <tr>
                  <th scope="col">질문</th>
                  <th scope="col" className="num">18편 중 수치 있음</th>
                  <th scope="col" className="num">수치 0</th>
                  <th scope="col" className="num">전체 주 수치 동반</th>
                  <th scope="col">GenRank 원문</th>
                </tr>
              </thead>
              <tbody>
                {AUDIT.spotlights.map((s) => (
                  <tr key={s.slug} className={s.unit === 0 ? "zero" : undefined}>
                    <td className="qname break-keep">{s.question}</td>
                    <td className="num strong">
                      {s.unit} / {s.n}
                    </td>
                    <td className={`num strong ${s.unit === 0 ? "red" : ""}`}>{s.zero}</td>
                    <td className="num">
                      {s.allUnit} / {s.allN}
                    </td>
                    <td>
                      <QLink url={s.url} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ④ 인용 원문 3건 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">④ 인용 원문 3건 — 답변 본문 그대로</h3>
          <div data-testid="audit-quotes" className="mt-1 grid gap-2 lg:grid-cols-3">
            {AUDIT.quotes.map((q) => (
              <figure key={q.id} data-testid={`quote-${q.id}`} className="flex flex-col border border-[#141413]/30 bg-[#FFFDF8] p-2">
                <figcaption className="font-mono text-[10px] leading-snug text-[#5F5E58]">
                  <span className="mr-1 bg-[#141413] px-1 py-0.5 font-bold text-[#F7F5EF]">{q.label}</span>
                  {q.model} · {q.week} · &ldquo;{q.question}&rdquo;
                </figcaption>
                <blockquote className="mt-1.5 flex-1 break-keep border-l-2 border-[#0F766E] pl-2 text-[11.5px] leading-relaxed text-[#141413]">
                  {q.excerpt}
                  {q.tail ? <span className="text-[#5F5E58]"> {q.tail}</span> : null}
                </blockquote>
                <p className="mt-1.5 break-keep text-[10.5px] leading-snug text-[#2A2A27]">{q.note}</p>
                <p className="mt-1 font-mono text-[10px]">
                  <QLink url={q.url} />
                </p>
              </figure>
            ))}
          </div>

          {/* 축 뒤바뀜 */}
          <div data-testid="axis-swap" className="mt-2 border border-[#B91C1C] bg-[#F7E3E0] px-2.5 py-2">
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.06em] text-[#B91C1C]">축 순서 뒤바뀜 실제 사례</p>
            <p className="mt-0.5 break-keep text-[12px] leading-snug text-[#141413] sm:text-[13px]">
              {AUDIT.axisSwap.model}가 {AUDIT.axisSwap.weeks.join("·")} 두 주에 걸쳐 <strong>{AUDIT.axisSwap.question}</strong> 답변에서 &ldquo;{AUDIT.axisSwap.aiText}&rdquo;(가로×높이×깊이)로 표기했습니다. 공식 스펙은{" "}
              <strong>{AUDIT.axisSwap.official}</strong>(가로×깊이×높이)입니다. W×D×H로 읽으면 깊이가 {AUDIT.axisSwap.aiDepthCm}cm(실제 {AUDIT.axisSwap.officialDepthCm}cm)가 됩니다. 같은 모델을 {AUDIT.axisSwap.fixedWeek} 주에는 &ldquo;
              {AUDIT.axisSwap.fixedText}&rdquo;로 축을 명시했습니다. <QLink url={AUDIT.axisSwap.url} />
            </p>
          </div>

          {/* ⑤ 모델별 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">⑤ AI 모델별 수치 누락률 — &apos;원룸·소형&apos; 표현 답변 중 cm/mm 수치 0</h3>
          <div className="audit-wrap">
            <table data-testid="audit-model-table" className="audit-table min-w-[720px]">
              <caption className="sr-only">AI 모델별 답변 수, cm/mm 수치 동반 비율, 원룸·소형 표현 답변 중 수치 누락률</caption>
              <thead>
                <tr>
                  <th scope="col">AI 모델</th>
                  <th scope="col" className="num">답변 n</th>
                  <th scope="col" className="num">cm/mm 수치 있음</th>
                  <th scope="col" className="num">원룸·소형 표현</th>
                  <th scope="col" className="num">그중 수치 0 (누락률)</th>
                  <th scope="col">원문</th>
                </tr>
              </thead>
              <tbody>
                {AUDIT.models.map((m) => (
                  <tr key={m.model}>
                    <td className="strong">
                      {m.model}
                      <span className="model-note">{m.note}</span>
                    </td>
                    <td className="num">{m.n}</td>
                    <td className="num">
                      {m.unit} ({pct1(m.unitPct)}%)
                    </td>
                    <td className="num">{m.small}</td>
                    <td className={`num strong ${m.model === bestModel.model ? "red" : ""}`}>
                      {m.smallNoUnit} ({pct1(m.smallNoUnitPct)}%)
                    </td>
                    <td>
                      <QLink url={Q_AIRCON} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-1 break-keep font-mono text-[10px] leading-snug text-[#5F5E58]">
            누락률이 가장 높은 모델은 {bestModel.model}({pct1(bestModel.smallNoUnitPct)}%), 가장 낮은 모델은 {worstModel.model}({pct1(worstModel.smallNoUnitPct)}%)입니다. Bing Copilot·Google AI Mode는 11-29 주(20~21편)만 측정됐습니다.
          </p>

          {/* ⑥ 부분집합 */}
          <h3 className="mt-3 text-[13px] font-black tracking-tight sm:text-[14px]">⑥ 부분집합별 — 같은 패턴이 모든 잘라내기에서 반복됩니다</h3>
          <div className="audit-wrap">
            <table data-testid="audit-subset-table" className="audit-table min-w-[640px]">
              <caption className="sr-only">부분집합별 답변 수, cm/mm 수치 비율, 원룸·소형 표현 중 수치 누락률</caption>
              <thead>
                <tr>
                  <th scope="col">집합</th>
                  <th scope="col" className="num">n</th>
                  <th scope="col" className="num">cm/mm 수치</th>
                  <th scope="col" className="num">설치 키워드</th>
                  <th scope="col" className="num">원룸·소형 중 수치 0</th>
                  <th scope="col">원문</th>
                </tr>
              </thead>
              <tbody>
                {AUDIT.subsets.map((s) => (
                  <tr key={s.key}>
                    <td className="qname break-keep">{s.label}</td>
                    <td className="num">{num(s.n)}</td>
                    <td className="num">
                      {s.unit} ({pct1(s.unitPct)}%)
                    </td>
                    <td className="num">
                      {s.inst} ({pct1(s.instPct)}%)
                    </td>
                    <td className="num strong teal">
                      {s.smallNoUnit} ({pct1(s.smallNoUnitPct)}%)
                    </td>
                    <td>
                      <QLink url={Q_FRIDGE} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-2 break-keep font-mono text-[9.5px] leading-snug text-[#5F5E58]">
            ※ 집계 기간 {AUDIT.meta.periodStart} ~ {AUDIT.meta.periodEnd} (4주: {AUDIT.meta.weeks.join(", ")}) · 185개 질문 × 3개 전수 주 + 핵심 21문항 × 2026-11-29 · 정상 답변 {num(AUDIT.meta.answersOk)}편(전체{" "}
            {num(AUDIT.meta.answersTotal)}편) · {AUDIT.meta.models}개 AI 모델(주간 6곳) · 출처: GenRank.com · 원본 집계 스크립트: projects/genrank-geo-rx-research/v14/build_bundle.py
          </p>
        </div>
      </div>
    </section>
  );
}
