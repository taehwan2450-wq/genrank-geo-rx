# 내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 (v14)

**AI가 '원룸·소형'이라 말한 답변 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다.** — GenRank.com AI 답변 원문 3,496편 실측 (2026-11-29~12-20 · 185개 질문)

첫 자취·이사를 앞둔 20대가 **결제 직전 밤**, AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV가 내 원룸 현관문 90cm를 들어가고 문을 열면 벽에 부딪히지 않는지, **2D SVG 도면** 위에 놓아 10초 만에 판정하는 도구입니다. (GenRank 2027 · 참가번호 0197)

**실배포**: https://genrank-geo-rx.vercel.app · **시연 영상**: https://youtu.be/eWOXFRg4V-Y · **화면 폭 실측 기록**: [`docs/phone.md`](docs/phone.md)

## v14 실배포 캡처 6장 (모바일 390×844 · 데스크톱 1280×800)

| 모바일 첫 화면(통과) | 모바일 간섭 발생(불가) | 모바일 데이터 실측 |
|---|---|---|
| ![모바일 390×844 첫 화면 — 제목 내 원룸에 진짜 들어가?, 부제 AI가 원룸·소형이라 말한 1,200편 중 896편(74.7%)은 cm 수치를 안 적었습니다, 2D 도면 통과: 입주 가능 도장, 물건 놓기/교체·실측 복사·PNG 3버튼, 출처: GenRank.com](https://genrank-geo-rx.vercel.app/screenshots/v14-mobile-first.png) | ![모바일 390×844 간섭 발생 — 매트리스를 현관문 90도 열림 부채꼴 위로 끌어 적색 해칭과 불가: 간섭 발생 도장, 최소 통로 0cm](https://genrank-geo-rx.vercel.app/screenshots/v14-mobile-interference.png) | ![모바일 390×844 데이터 실측 — AI 답변 원문 3,496편 집계, 1,200편 중 896편(74.7%) cm 수치 0, genrank.com/ko-kr/q 링크](https://genrank-geo-rx.vercel.app/screenshots/v14-mobile-data-audit.png) |

| 데스크톱 첫 화면(통과) | 데스크톱 간섭 발생(불가) | 데스크톱 데이터 실측 |
|---|---|---|
| ![데스크톱 1280×800 첫 화면 — 왼쪽 2D SVG 도면 300×480cm 통과: 입주 가능, 오른쪽 판정 바 최소 통로 90cm 점유율 20.2% 놓은 물건 3개와 물건 놓기/교체·실측 복사·PNG 버튼, 출처: GenRank.com](https://genrank-geo-rx.vercel.app/screenshots/v14-desktop-first.png) | ![데스크톱 1280×800 간섭 발생 — 매트리스가 현관문 90도 열림 부채꼴과 겹쳐 불가: 간섭 발생, 물건 놓기/교체 버튼에 대안 1 배지, 팔레트의 1클릭 대체 모델 제안](https://genrank-geo-rx.vercel.app/screenshots/v14-desktop-interference.png) | ![데스크톱 1280×800 데이터 실측 — 3,496편 항목별 집계 표, 설치 공간 키워드 8종, 개별 질문 스포트라이트, 인용 원문 3건과 genrank.com/ko-kr/q/slug 링크, AI 모델별 누락률 표](https://genrank-geo-rx.vercel.app/screenshots/v14-desktop-data-audit.png) |

## 디자인 원칙 — 건축 도면 / 제도지 스타일

- **색 3종만**: 종이색 `#F7F5EF` · 먹색 `#141413` · 판정 액센트 청록 `#0F766E` / 적색 `#B91C1C`. 카드 그림자·그라데이션·유리 효과·이모지 아이콘 **0개**.
- **첫 화면(Above the fold) 극단적 단순화**: ① 제목 `내 원룸에 진짜 들어가?` + 부제 한 줄 ② 2D SVG 도면 + 1클릭 버튼 3개(`물건 놓기/교체` · `실측 복사` · `PNG`) ③ 작은 출처 한 줄(`출처: GenRank.com · 2026-11-29~12-20 실측(3,496편)`).
- 그 아래 명확한 섹션으로 분리: **[데이터 실측]** · **[치수 출처 표]** · **[내 방 저장 · 다음 주 알림]** · **[물건 놓기/교체 · 방 설정]** · 빈 상태(놓은 물건 0개) / API 실패 안내 UI.
- **6개 화면 폭 실측**: 320 / 360 / 390 / 414 / 768 / 1280px에서 가로 오버플로 **0px**, 대비 AA(최저 4.75:1), 첫 화면 도면 y좌표·글자 크기·버튼 높이 기록 → [`docs/phone.md`](docs/phone.md) (Playwright `e2e14.mjs`가 자동 생성).

## 데이터 실측 — GenRank.com AI 답변 원문 3,496편 (2026-11-29~12-20, 185개 질문)

- AI가 **'원룸·소형·콤팩트·슬림·좁은'**이라 말한 답변 **1,200편 중 896편(74.7%)**이 cm/mm 수치를 단 1개도 적지 않았습니다. ('원룸' 단어 답변 511편 중 **398편(77.9%)** 수치 0)
- 설치 공간 키워드: 문 열림·도어 반경 **110편(3.1%)** · 방열 **10편(0.3%)** · 배면 간격 **11편(0.3%)** · 통로 폭 **4편(0.1%)** · 전면 여유 **3편(0.1%)**. 강한 간섭 5종 합쳐 3.7%.
- 개별 질문 18편 기준: '원룸 벽걸이 에어컨' 0편 · '무선청소기' 0편 · '제습기' 0편이 수치를 적음.
- 카탈로그 **16개 중 8개** 제품은 AI가 이름을 부르면서도 cm/mm 수치 0건 (퓨리케어 360° · 타워프라임+ · 코드제로 A5 · 시디즈 T50 · 허먼밀러 에어론 · 삼성 S95H · 버디쿡 · 에센자 미니).
- **축 뒤바뀜 사례**: GPT-6 Luna가 LG B182W13을 `555×1,400×585mm`(가로×높이×깊이)로 적어 W×D×H로 읽으면 깊이가 140cm(실제 58.5cm)가 됨. 공식은 `555×585×1,400mm`.
- 모델별 누락률: Naver AI Briefing 86.0% · Gemini 3.5 Flash-Lite 81.5% · Claude Haiku 5.5 72.7% · Google AI Overviews 72.6% · GPT-6 Luna 67.5% · Naver AI Tab 65.0%.
- 집계 스크립트 `projects/genrank-geo-rx-research/v14/build_bundle.py` → 번들 `src/data/answer-audit-v14.json`(12.6KB). 모든 수치 옆에 `genrank.com/ko-kr/q/{slug}` · `genrank.com/ko-kr/e/{slug}` 클릭 링크.

| GenRank API v2 경로 | 이 앱에서의 쓰임 |
| --- | --- |
| `GET /api/v2/questions/{slug}/results?language=ko&week={week}` | 답변 원문 3,496편 전수 집계(빌드 타임 번들) — [데이터 실측] 섹션 |
| `GET /categories/{key}/rankings?language=ko&limit=50` | 8개 카테고리 AI 추천 항목 16개(순위·점수·전주 순위·측정 주차). 5분 TTL 캐시 + 실패 시 실측 스냅샷 폴백 |
| `GET /categories/{key}/matrix?language=ko&limit=50` | 최근 4주 AI 6곳 모델별 언급/시도(편차) — 서버 TTL 캐시 |
| `https://www.genrank.com/ko-kr/q/{slug}` · `/ko-kr/e/{slug}` · `/ko-kr/c/{key}` | 첫 HTML에 클릭 링크로 그대로 노출. 화면 상단·판정 바·푸터에 `출처: GenRank.com` 리터럴 SSR |

## 판정 엔진 (순수 기하, `src/lib/geometry.ts`)

1. 방 가로×세로(150~1000cm)·프리셋(5평 300×480 · 6평 340×520 · 7.5평 400×550cm) · 현관문 위치/여는 방향/경첩(90cm) · 창문 · 콘센트.
2. 물체 겹침 적색 해칭 · 현관문 90° 열림 부채꼴 간섭 · 현관→방 중앙 60cm 통로(BFS) · 창문 앞 30cm/콘센트 가림 · 전면 개폐 여유(냉장고 55cm·세탁기 58cm·로봇 도크 60cm·의자 30cm) · 배면 방열 5cm.
3. 판정 도장 `통과: 입주 가능` / `주의: 통로 좁음` / `불가: 간섭 발생`.
4. 도면 드래그(5cm 스냅) · 90° 회전 · 치수 수정 · 치수 초기화 · 방에서 빼기 · 1클릭 대체 모델 교체 · PNG · 공유 링크 · 실측 체크리스트 · .ics(D-7 · 매주 월요일) · 방 저장/재방문 배지.
5. 주소: `/` · `/room/5pyeong` `/room/6pyeong` `/room/7p5pyeong` · `/palette/{category}` (8) · `/item/{category}/{slug}` (16) — 각각 고유 title·description·canonical·절대 OG(`/api/og?...`) · 홈 `og-v14.png` 1200×630.

## 검증 (v14)

- `npx tsc --noEmit` · `npm run lint` · `npm run build` 통과
- `verify14.mjs` — 3,496편 실측 수치 정합성(answers.jsonl 독립 재계산), `출처: GenRank.com` 리터럴 3곳, 클릭 링크(q/e/c) 수, 빈 상태·API 안내 UI, OG, 거짓 필드 0, 키 노출 0
- `e2e14.mjs` — 6개 폭 오버플로 0 실측 → `docs/phone.md` 자동 생성, 드래그·회전·치수·간섭·1클릭 대체·PNG·공유 URL·저장·.ics·빈 상태·콘솔 에러 0
- `livecheck14.mjs` / `shots-live14.mjs` — 실배포 라이브 검증 + `public/screenshots/v14-*.png` 6장 캡처
- 공개 페이지 URL 형식 확인: `https://www.genrank.com/ko-kr/q/{slug}` (질문) · `https://www.genrank.com/ko-kr/e/{slug}` (항목) · `https://www.genrank.com/ko-kr/c/{key}` (카테고리)

## 로컬 실행

```bash
npm install
npm run dev      # http://localhost:3000 — GENRANK_API_KEY 없으면 2026-52주 실측 스냅샷으로 동작
npm run build && npm run start
```

> GenRank 공모전 제출 폼은 이 버전에서 건드리지 않습니다. `GENRANK_API_KEY`는 서버 환경변수 전용이며 클라이언트 번들·HTML에 노출되지 않습니다.
