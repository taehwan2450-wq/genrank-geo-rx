# AI 거품 판독기 — 사람들(한국어 위키 30일 조회수) vs AI 6곳 (v12)

> **한 줄 정의**: GenRank AI 6곳 추천 순위와 한국어 위키백과 최근 30일 실제 조회수를 정면 대조해, AI가 1위라며 미는 **거품 1위**와 AI가 놓친 **보석 1위**를 2장의 대조 카드로 바로 보여 주고, 복붙용 기사 팩트체크 리드문·제목 3안·주목 저장·다음 주 점검 일정을 주는 판독기.
> **누가·언제**: 주 1회 콘텐츠 캘린더를 짜는 1인 마케터·에디터가 월요일 오전 9시, 콘텐츠 기획 전 “AI가 1위라고 미는 게 정말 사람들도 찾는 걸까?”를 10초 만에 확인할 때 엽니다.
> GenRank 개발·영상 공모전 2027 출품작 · 참가번호 **0197** · 배포 https://genrank-geo-rx.vercel.app · GitHub https://github.com/taehwan2450-wq/genrank-geo-rx · 시연 영상 https://youtu.be/eWOXFRg4V-Y · 측정 **2026-52주**(2026-12-21 기준) · 위키 30일 **2026-11-21 ~ 2026-12-20**

## 로컬 실행 (3줄)
```bash
echo "GENRANK_API_KEY=grk_..." > .env.local   # GenRank API v2 키(서버 환경변수 전용, 없으면 당일 스냅샷 폴백)
npm install && npm run dev                     # http://localhost:3000
npm run build                                  # 프로덕션 빌드(정적 120페이지)
```

## 사용한 외부 API
| API | 용도 | 엔드포인트 |
| --- | --- | --- |
| GenRank API v2 | AI 6곳 추천 순위 · 채널 언급 · 실측 질문 | `GET https://www.genrank.com/api/v2/categories/{key}/rankings?language=ko` · `/entities/{id}/overview` · `/models` |
| Wikimedia Pageviews API | 한국어 위키백과 30일 실제 조회수(봇 제외 user) | `GET https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ko.wikipedia/all-access/user/{title}/daily/{from}/{to}` |
| 동적 OG (`/api/og`) | 항목 카드 `layout=bubble`(103장) · 업종 카드 `layout=category`(8개) · 홈 `og-v12.png` | `GET /api/og?layout=bubble|category&…` (1200×630 PNG) |

## 실제 화면 — 데스크톱 1440×900 · 모바일 390×844 실캡처 (`docs/screenshots/` = `public/screenshots/`, 공개 URL `https://genrank-geo-rx.vercel.app/screenshots/v12-*.png`)
| **실배포 라이브 — 데스크톱 1440×900** (`v12-live-desktop.png`) | **실배포 라이브 — 모바일 390×844** (`v12-live-mobile.png` · `downloads/genrank-v12-live-mobile.png`) |
| --- | --- |
| ![v12 라이브 데스크톱](docs/screenshots/v12-live-desktop.png) | ![v12 라이브 모바일](docs/screenshots/v12-live-mobile.png) |

| 데스크톱 첫 화면 — 오늘의 뉴스감 1위 한 줄 + 대조 카드 2장(거품 1위 vs 보석 1위) + 바로 할 일 4버튼 | 모바일 첫 화면 390×844 — 뉴스감 1위 + 대조 카드 2장 + 바로 할 일 버튼이 한 화면에 |
| --- | --- |
| ![v12 데스크톱 첫 화면](docs/screenshots/v12-desktop-first.png) | ![v12 모바일 첫 화면](docs/screenshots/v12-mobile-first.png) |

| 팩트체크 리드문 복사(대조 카드 안) | 모바일 리드문 복사 — 실측 숫자로 서버 생성 문장 |
| --- | --- |
| ![v12 데스크톱 리드문](docs/screenshots/v12-desktop-lead.png) | ![v12 모바일 리드문](docs/screenshots/v12-mobile-lead.png) |

| 제목 3안 펼침 + 원클릭 복사 | 1:1 괴리 순위표 노출 + 행 확장 상세(지연 마운트) |
| --- | --- |
| ![v12 제목 3안](docs/screenshots/v12-desktop-titles.png) | ![v12 행 확장 상세](docs/screenshots/v12-desktop-detail.png) |

| 전 업종 총결산 — AI 1위=조회수 1위 0/8 + 거품·보석 TOP 3 | K-Pop 탭 전환 — 스트레이 키즈(+9) vs 리센느(−10) |
| --- | --- |
| ![v12 전 업종 총결산](docs/screenshots/v12-desktop-cross.png) | ![v12 K-Pop](docs/screenshots/v12-desktop-kpop.png) |

| 항목 전용 페이지 `/bubble/{업종}/{항목}` + 동적 OG | 모바일 행 확장 상세 · 모바일 전 업종 · 모바일 K-Pop |
| --- | --- |
| ![v12 항목 전용 페이지](docs/screenshots/v12-desktop-share.png) | ![v12 모바일 행 상세](docs/screenshots/v12-mobile-expanded.png) · ![v12 모바일 전 업종](docs/screenshots/v12-mobile-cross.png) · ![v12 모바일 K-Pop](docs/screenshots/v12-mobile-kpop.png) |

- 저장소 전체 캡처: `v12-desktop-{first,lead,titles,detail,cross,kpop,share}.png` · `v12-mobile-{first,lead,expanded,cross,kpop,share,empty,notfound}.png` · **실배포 라이브 캡처** `v12-live-desktop.png` · `v12-live-desktop-lead.png` · `v12-live-mobile.png` (`downloads/genrank-v12-live-desktop.png` · `downloads/genrank-v12-live-mobile.png`와 동일).
- 실배포 라이브 실측(실시간 Wikimedia 창 11.22~12.21): 송가인 **1,490회**(대중 13위·+12계단) · 이찬원 **7,110회**(1/4.8) · 이미자 **6,836회**(AI 14위·−12계단·4.6배) · 위키 실시간 14/14 · GenRank 실시간. (아래 실측 수치표는 스냅샷 2026-12-21 기준으로 1,483회·6,919회.)
- 디자인: 종이 `#f2eee4` · 잉크 `#1c1917` · 카드 `#fbf9f3` · **적/청 한 쌍만**(거품 `#b3261e`, 보석 `#1d4ed8`) · 제목 세리프 · 수치 모노스페이스 · 그라데이션·이모지 장식 없음. v12의 주인공은 **2장짜리 대조 카드(거품 1위 빨간 상단 띠 · 보석 1위 파란 상단 띠)와 그 안의 바로 할 일 4버튼**입니다.

## v12에서 바뀐 것 (2026-12-23) — v10.1 만점 구조 복구 + v11 검증 이득만 결합
v11(56.1점, 51위)은 첫 화면을 저울 SVG·판정 영수증이 차지해 **“설명을 읽은 뒤에야 쓸모가 보인다”**는 지적과 함께 사용자와 문제 9.2→5.8 · 핵심 기능 10.0→8.3으로 내렸습니다. 반면 v11에서 실제로 오른 것은 **검색 노출 8.5→9.5**(업종별 동적 OG)와 뉴스감 1위(리센느 13,612회·5.1배)·복붙용 리드문이었습니다. v12는 이 둘만 남기고 첫 화면을 v10.1(63.7점) 구조로 되돌립니다.

1. **첫 화면 = v10.1 2장 대조 카드 복구** — 저울 SVG(`BalanceScale`)와 판정 영수증(`ScaleReceipt`)을 첫 화면에서 제거했습니다. 업종 탭 바로 아래에 **AI 거품 1위(과대 추천)**와 **AI가 놓친 1위(저평가 보석)** 카드 2장이 좌우(모바일은 세로)로 놓이고, 카드마다 링크 2종·바로 할 일 버튼 4개가 붙습니다. 모바일 `390×844` 첫 화면 안에 카드 2장과 버튼 4개(둘째 카드 버튼 끝 y=837)가 모두 들어옵니다.
2. **오늘의 뉴스감 1위 — 한 줄 스트립 (v11 이득)** — 제목 바로 아래 작고 선명한 한 줄: **“전 업종 112개 자동 계산 · 리센느(K-Pop) 13,612회(전체 1위)인데 AI는 11위 · 방탄소년단(2,658회)의 5.1배”** + 원클릭 `자세히 보기 →`(리센느 항목 전용 페이지 `/bubble/content-music-kpop/리센느`). 선정 규칙은 8개 업종 112개 항목 자동 계산(업종별 ‘AI 1위 조회수 vs 조회수 1위’ 절대 차 최대)이며 하드코딩하지 않습니다.
3. **뉴스 환산 한 줄 (v11 이득)** — 대조 카드마다 한 줄: 송가인 “AI 1위인데 실제 조회수는 같은 분야 위키 1위 이찬원(7,052회)의 **1/4.8** (1,483회) · 전 업종 위키 연결 103개 중 조회수 34위”, 이미자 “AI 14위인데 실제 조회수는 AI 1위 송가인(1,483회)의 **4.7배** (6,919회) · 전 업종 3위”.
4. **바로 할 일 4종을 대조 카드에 직관적으로** — ① **팩트체크 리드문 복사**(v11 신규: 실측 숫자로 서버가 만든 복붙용 기사 리드문, 원클릭 복사 + 펼침 패널) ② **콘텐츠 제목 3안**(복사) ③ **주목 저장**(localStorage `bubble-watch-v1`, 상단 상태 바 카운트 즉시 반영) ④ **다음 주 점검 `.ics`**(2026-12-28 09:00 KST, `TRIGGER:-PT30M`). 모바일에서는 4버튼이 한 줄에 들어가게 짧은 라벨(`리드문 복사`·`제목 3안`·`주목 저장`·`.ics 일정`)을 씁니다.
5. **검색 노출 9.5 → 10.0 강화** — 홈 `og:image`/`twitter:image` 절대 URL(`https://genrank-geo-rx.vercel.app/og-v12.png`, 1200×630). 업종별 동적 `metadata` + `/api/og?layout=category` 8개 유지. **항목별 전용 페이지 `/bubble/{업종}/{항목}` 103장**의 고유 `title`·`meta description`·절대 URL `og:image`(`/api/og?layout=bubble`)를 유지하고, 심사위원이 찾기 쉽도록 **순위표 14행 요약마다 `항목 카드 →` 링크를 첫 HTML에 노출**하며 아래 “주소별 동적 메타데이터”에 실제 URL 예시를 적었습니다.
6. **만점 항목 보존** — 첫 HTML에 `https://www.genrank.com/ko-kr/e/{slug}` 링크 14개 이상 + `c/{key}` 카테고리 링크(순위표를 다시 접힌 서랍이 아니라 첫 화면 아래 표로 노출) · 측정 주차 2026-52주·위키 기간 표기 · 15분/6시간 캐시 + 새 주차 감지 · API 키 서버 전용 · 빈 결과/폴백/오류 안내 · README 최상단 실행법.
7. **작품명 복귀** — `AI 거품 판독기 — 사람들(한국어 위키 30일 조회수) vs AI 6곳`.

## 첫 화면에서 바로 보이는 것 (10초 검증)
1. **헤더** “AI 거품 판독기 · 사람들(한국어 위키 30일) vs AI 6곳” + **재방문 상태 바**(`2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 N건 · 다음 측정 D-5(12.28)`). 새 주차가 감지되면 주황 배지.
2. **H1 “AI가 1위라던 것, 사람들은 얼마나 찾았을까?”** + 페르소나 부제(“월요일 오전 9시, 1인 마케터·에디터가 콘텐츠 기획 전 AI가 미는 1위를 한국어 위키 30일 조회수로 10초 검증합니다.”) + 측정 주차·위키 기간.
3. **오늘의 뉴스감 1위 한 줄 스트립** — 전 업종 112개 자동 계산 한 줄 + `자세히 보기 →`.
4. **업종 탭 8개**(트로트·K-Pop·K-드라마·한국 영화·산·등산로·암호화폐·기업·회사·순문학, 44px 터치).
5. **대조 카드 2장** — 왼쪽/위: AI 거품 1위(송가인 +12계단) · 오른쪽/아래: AI가 놓친 1위(이미자 −12계단). 카드마다 GenRank 원문·위키백과 문서 링크, 뉴스 환산 한 줄, 바로 할 일 4버튼(리드문 복사·제목 3안·주목 저장·.ics 일정), `항목 카드 →`(공유 페이지).
6. **1:1 괴리 순위표 (첫 화면 아래, 접힘 없음)** — 14행 전체. 행을 누르면 30일 조회 추이·AI 6채널 언급·질문 요약·출처·바로 할 일이 지연 마운트로 열립니다. 행 요약에 `genrank.com ↗`과 `항목 카드 →`가 함께 있습니다.
7. **이번 주 전 업종 총결산** — “AI 6곳 1위가 한국어 위키 30일 조회수 1위와 같은 업종은 0/8곳” + 가장 큰 거품/보석 TOP 3.
8. **푸터** — 데이터 출처·API 경로·실시간/스냅샷 상태·집계 제외 원칙.

## 주소별 동적 메타데이터 — 실제 URL 예시 (검색 엔진·공유 카드)
| 주소 (실제 예시) | `<title>` | `meta description` | `og:image` (절대 URL, 1200×630) |
| --- | --- | --- | --- |
| `https://genrank-geo-rx.vercel.app/` | `AI 거품 판독기 — 사람들(한국어 위키 30일 조회수) vs AI 6곳 \| GenRank 2027` | GenRank AI 6곳 추천 순위와 한국어 위키백과 최근 30일 실제 조회수를 정면 대조해 AI만 미는 거품과 AI가 놓친 진짜 인기(보석)를 찾는 판독기… | `https://genrank-geo-rx.vercel.app/og-v12.png` (+ `twitter:image` 동일) |
| `https://genrank-geo-rx.vercel.app/?c=content-music-kpop` | `K-Pop — AI 1위 방탄소년단 vs 사람들 1위 리센느 (5.1배) \| AI 거품 판독기 2026-52주` | `K-Pop 2026-52주 정면 대조: GenRank AI 6곳은 방탄소년단을 1위로 꼽았지만, 한국어 위키백과 30일 실제 조회수는 2,658회. 사람들 1위 리센느(13,612회, AI 11위·격차 −10계단)의 5.1배. 위키 2026-11-21 ~ 2026-12-20 · 출처 GenRank.com × Wikimedia Pageviews API` | `https://genrank-geo-rx.vercel.app/api/og?layout=category&cat=K-Pop&aiName=방탄소년단&aiViews=2658&topName=리센느&topViews=13612&topAiRank=11&gap=-10&ratio=5.1&week=2026-52주&from=2026-11-21&to=2026-12-20` |
| `https://genrank-geo-rx.vercel.app/?c=content-music-trot` | `트로트 — AI 1위 송가인 vs 사람들 1위 이찬원 (4.8배) \| AI 거품 판독기 2026-52주` | 트로트 2026-52주 정면 대조: AI 6곳은 송가인을 1위로 꼽았지만 위키 30일 조회수는 1,483회. 사람들 1위 이찬원(7,052회, AI 4위·격차 −3계단)의 4.8배… | `https://genrank-geo-rx.vercel.app/api/og?layout=category&cat=트로트&…` |
| `https://genrank-geo-rx.vercel.app/bubble/content-music-trot/%EC%86%A1%EA%B0%80%EC%9D%B8` (항목 전용, 103페이지 정적 생성) | `송가인 — AI 1위 vs 대중 13위 (+12계단) \| AI 거품 판독기 2026-52주` | `트로트 2026-52주: GenRank AI 6곳은 송가인을 1위로 추천했지만, 한국어 위키백과 30일 실제 조회수는 1,483회(대중 13위)입니다. 격차 +12계단 · AI 과대 추천. 출처: GenRank.com × Wikimedia Pageviews API` | `https://genrank-geo-rx.vercel.app/api/og?layout=bubble&cat=트로트&entity=송가인&ai=1&pub=13&views=1483&gap=12&week=2026-52주&from=2026-11-21&to=2026-12-20` |
| `https://genrank-geo-rx.vercel.app/bubble/content-music-kpop/%EB%A6%AC%EC%84%BC%EB%8A%90` | `리센느 — AI 11위 vs 대중 1위 (−10계단) \| AI 거품 판독기 2026-52주` | K-Pop 2026-52주: GenRank AI 6곳은 리센느를 11위로 추천했지만, 한국어 위키백과 30일 실제 조회수는 13,612회(대중 1위)입니다… | `https://genrank-geo-rx.vercel.app/api/og?layout=bubble&cat=K-Pop&entity=리센느&ai=11&pub=1&views=13612&gap=-10&…` |

| 코드 위치 | 하는 일 |
| --- | --- |
| `src/app/page.tsx` `generateMetadata({ searchParams })` | 홈(`/`, `og-v12.png`)과 8개 업종(`/?c={key}`, `/api/og?layout=category`)의 title·description·canonical·openGraph·twitter |
| `src/app/bubble/[category]/[entity]/page.tsx` `generateMetadata` + `generateStaticParams` | 항목별 103페이지의 고유 title·description·canonical·절대 `og:image`(`/api/og?layout=bubble`) — `listShareParams()`로 정적 생성 |
| `src/app/api/og/route.tsx` | `layout=bubble` 항목 카드(103) · `layout=category` 업종 카드(8) · 기본 범용(홈 `og-v12.png`) |
| `src/app/layout.tsx` | `metadataBase`, 기본 metadata, JSON-LD(WebSite·WebApplication·FAQPage) |
| `src/app/sitemap.ts` · `robots.ts` | 홈 + 8개 업종 + 항목 103개 사이트맵 · 전체 허용 robots(noindex 없음) |
| `next.config.ts` | 과거 주소 `/c/{업종}` → `/?c={업종}`(307) 등 리다이렉트 |

## 서버 라우트
| 라우트 | 하는 일 |
| --- | --- |
| `GET /api/bubble?category={key}` | 판독 보드 JSON — 실시간 GenRank 순위(15분 캐시) + Wikimedia 30일 조회수(6시간 캐시, 실패 항목 스냅샷 폴백). 없는 업종은 404 `{ ok:false, code:"UNKNOWN_CATEGORY" }` |
| `GET /api/bubble?summary=1` | 전 업종 총결산(거품/보석 TOP 3) JSON |
| `GET /api/og?layout=bubble&…` | 항목 동적 공유 카드 PNG(1200×630) |
| `GET /api/og?layout=category&…` | 업종 동적 OG PNG(AI 1위 vs 사람들 1위 · 배수 · 격차) |
| `GET /` (`?c={업종}`) | 서버 컴포넌트에서 `getBubbleBoard()` · `getHeadlineNews()` · `buildReceiptBoardData()` · `newsConversionLine()` 실행 (같은 캐시·폴백 공유) |
| `GET /bubble/{업종}/{항목}` | 항목 전용 페이지(정적 103장) — 결과 카드·30일 추이·채널 언급·질문 요약·동적 OG 미리보기 |

## 실측 수치표 (스냅샷 2026-12-21 생성 · `src/data/bubble-snapshot.json` — 전부 실제 API 응답)

### 오늘의 뉴스감 1위 — 자동 계산 규칙과 결과
- **규칙**: 업종마다 `사람들 1위(위키 30일 조회수 최다) 조회수 − AI 1위 항목 조회수`가 가장 큰 업종을 오늘의 뉴스감 1위로 선정(동점이면 조회수 큰 쪽).
- **결과(2026-52주 스냅샷)**: **리센느 (K-Pop)** — 30일 위키 **13,612회**(전 업종 103개 중 1위) · AI 6곳은 K-Pop **11위** · 대중 1위 · 격차 **−10계단** · 같은 분야 AI 1위 방탄소년단(2,658회)의 **5.1배** (차이 10,954회).
- **AI 1위 = 위키 조회수 1위인 업종: 0/8** — 8개 업종 모두 AI 1위와 실제 조회수 1위가 갈렸습니다.

| 업종 | AI 1위 (GenRank) | AI 1위 위키 30일 | 사람들 1위 (조회수) | 사람들 1위 위키 30일 | 배수 |
| --- | --- | ---: | --- | ---: | ---: |
| 트로트 | 송가인 | 1,483회 | 이찬원 (AI 4위 · −3계단) | 7,052회 | 4.8배 |
| K-Pop | 방탄소년단 | 2,658회 | 리센느 (AI 11위 · −10계단) | 13,612회 | 5.1배 |
| K-드라마 | 오징어 게임 | 780회 | 시그널 (AI 6위 · −5계단) | 3,584회 | 4.6배 |
| 한국 영화 | 기생충 | 838회 | 왕과 사는 남자 (AI 7위 · −6계단) | 1,691회 | 2.0배 |
| 산·등산로 | 설악산 | 1,135회 | 한라산 (AI 5위 · −4계단) | 2,084회 | 1.8배 |
| 암호화폐 | 이더리움 | 244회 | 비트코인 (AI 2위 · −1계단) | 1,538회 | 6.3배 |
| 기업·회사 | SK하이닉스 | 1,717회 | 엔비디아 (AI 4위 · −3계단) | 5,346회 | 3.1배 |
| 순문학 | 소년이 온다 | 692회 | 돈키호테 (AI 4위 · −3계단) | 936회 | 1.4배 |

### 업종별 AI 거품 1위 / AI가 놓친 1위
| 업종 (GenRank key) | AI 거품 1위 (AI 순위 → 대중 순위 · 격차 · 위키 30일) | AI가 놓친 보석 1위 (AI 순위 → 대중 순위 · 격차 · 위키 30일) | 매핑 |
| --- | --- | --- | --- |
| **한국 영화** `content-film-korean` | 명량 — AI 5위 → 대중 12위 · **+7계단** · 352회 | 헤어질 결심 — AI 13위 → 대중 6위 · **−7계단** · 551회 | 13/14 |
| **트로트** `content-music-trot` | 송가인 — AI 1위 → 대중 13위 · **+12계단** · 1,483회 | 이미자 — AI 14위 → 대중 2위 · **−12계단** · 6,919회 | 14/14 |
| **K-Pop** `content-music-kpop` | 스트레이 키즈 — AI 3위 → 대중 12위 · **+9계단** · 1,397회 | 리센느 — AI 11위 → 대중 1위 · **−10계단** · 13,612회 | 14/14 |
| **K-드라마** `content-tv-kdramas` | 갯마을 차차차 — AI 2위 → 대중 12위 · **+10계단** · 336회 | 첫사랑 — AI 12위 → 대중 2위 · **−10계단** · 1,920회 | 13/14 |
| **산·등산로** `places-travel-mountains` | 인왕산 — AI 6위 → 대중 13위 · **+7계단** · 185회 | 선자령 — AI 14위 → 대중 5위 · **−9계단** · 784회 | 14/14 |
| **암호화폐** `digital-crypto` | Solana — AI 3위 → 대중 8위 · **+5계단** · 10회 | 유니스왑(UNI) — AI 14위 → 대중 7위 · **−7계단** · 68회 | 10/14 |
| **기업·회사** `orgs-companies` | 애플 — AI 2위 → 대중 10위 · **+8계단** · 451회 | 구글 — AI 7위 → 대중 2위 · **−5계단** · 4,657회 | 12/14 |
| **순문학** `content-books-fiction` | 채식주의자 — AI 2위 → 대중 5위 · **+3계단** · 344회 | 운수 좋은 날 — AI 7위 → 대중 3위 · **−4계단** · 505회 | 13/14 |

### 전 업종 총결산 — 가장 큰 AI 거품 TOP 3 / 가장 아까운 보석 TOP 3
| 순위 | 가장 큰 AI 거품 TOP 3 | 가장 아까운 보석 TOP 3 |
| --- | --- | --- |
| 1 | **송가인** (트로트) — AI 1위 → 대중 13위 · +12계단 · 1,483회 | **이미자** (트로트) — AI 14위 → 대중 2위 · −12계단 · 6,919회 |
| 2 | **갯마을 차차차** (K-드라마) — AI 2위 → 대중 12위 · +10계단 · 336회 | **리센느** (K-Pop) — AI 11위 → 대중 1위 · −10계단 · 13,612회 |
| 3 | **스트레이 키즈** (K-Pop) — AI 3위 → 대중 12위 · +9계단 · 1,397회 | **첫사랑** (K-드라마) — AI 12위 → 대중 2위 · −10계단 · 1,920회 |

### 기본 업종 ‘트로트’ 1:1 괴리 순위표 전체 (14행 · 원문 출처 인덱스)
| AI 순위 | 항목 | 위키 30일 조회수 | 대중 순위 | 격차 | 판정 | GenRank 슬러그 | 위키백과 문서 |
| --- | --- | ---: | ---: | ---: | --- | --- | --- |
| 1 | 송가인 | 1,483회 | 13 | +12계단 | 거품 | `송가인` | `송가인` |
| 2 | 임영웅 | 4,167회 | 6 | +4계단 | 거품 | `임영웅` | `임영웅` |
| 3 | 장윤정 | 5,940회 | 3 | 0계단 | 균형 | `장윤정` | `장윤정` |
| 4 | 이찬원 | 7,052회 | 1 | −3계단 | 보석 | `이찬원` | `이찬원` |
| 5 | 박지현 | 1,091회 | 14 | +9계단 | 거품 | `박지현` | `박지현 (가수)` |
| 6 | 전유진 | 1,892회 | 12 | +6계단 | 거품 | `전유진` | `전유진` |
| 7 | 김다현 | 2,204회 | 11 | +4계단 | 거품 | `김다현` | `김다현 (가수)` |
| 8 | 영탁 | 2,272회 | 10 | +2계단 | 거품 | `영탁` | `영탁` |
| 9 | 남진 | 4,502회 | 4 | −5계단 | 보석 | `남진` | `남진 (가수)` |
| 10 | 주현미 | 2,829회 | 8 | −2계단 | 보석 | `주현미` | `주현미` |
| 11 | 김용빈 (트로트 가수) | 4,247회 | 5 | −6계단 | 보석 | `김용빈-트로트-가수` | `김용빈 (가수)` |
| 12 | 성리 | 3,901회 | 7 | −5계단 | 보석 | `성리` | `성리 (가수)` |
| 13 | 박서진 | 2,510회 | 9 | −4계단 | 보석 | `박서진` | `박서진 (1995년)` |
| 14 | 이미자 | 6,919회 | 2 | −12계단 | 보석 | `이미자` | `이미자` |

## 검증 (v12, 2026-12-23)
- `npx tsc --noEmit` ✓ · `npm run lint` ✓(0 warnings) · `npm run build` ✓ (**정적 120페이지**)
- `node projects/genrank-geo-rx-research/verify12.mjs` — **62/62 ✓**: 홈 200 · 홈 HTML **250,428바이트(< 400KB)** · H1·페르소나 부제(“월요일 오전 9시, 1인 마케터·에디터…”) · `og:image`/`twitter:image` 절대 URL(`og-v12.png` 1200×630) · 첫 HTML `genrank.com/ko-kr/e/{slug}` 링크 14개(고유 14) + `c/{key}` 카테고리 링크 · **첫 HTML 항목 페이지 `/bubble/…` 링크 14개(고유)·14행 요약 각각 `항목 카드 →`** · 상태 바 · 뉴스감 1위 스트립(리센느 13,612회·K-Pop 11위·5.1배·`자세히 보기` 링크) · 대조 카드 2장(송가인 +12계단/1,483회 · 이미자 −12계단/6,919회) · 뉴스 환산 2줄 · 바로 할 일 4버튼(리드문·제목 3안·주목 저장·.ics) · 리드문 서버 생성 · 저울/영수증 제거 확인 · 순위표 첫 화면 노출(접힘 없음)·행 14 · 상세 지연 마운트 · 0/8 총결산 · API 키 미노출 · K-Pop 동적 title·description·OG·canonical · **항목 전용 페이지 송가인 고유 title·description·절대 og:image·canonical** · 리다이렉트·사이트맵·robots.
- `node projects/genrank-geo-rx-research/e2e12.mjs` — Playwright **76/76 ✓**, 콘솔 에러 0(없는 항목 404 자원 제외):
  - 데스크톱 1440×900: 대조 카드 좌우 2장 · 바로 할 일 버튼 첫 화면 안(끝 y≤900) · **리드문 클릭 → 클립보드 일치·패널** · 제목 3안 생성·복사·3안 모두 복사 · 주목 저장 → 상태 바 1건·새로고침 유지·새 주차 배지 · `.ics` 다운로드(2026-12-28 09:00 KST·−PT30M) · 순위표 14행·행 확장 지연 마운트·상세 내용 · 총결산 0/8 · K-Pop 탭 전환·동적 meta · 항목 페이지 고유 meta.
  - 모바일 390×844: **가로 오버플로 0**(모든 단계) · **첫 화면 안에 대조 카드 2장(둘째 카드 y=588)과 버튼 4개(둘째 카드 버튼 끝 y=837 ≤ 844)** · 4버튼 한 줄(높이 34px) · 탭 44px · 리드문 복사·패널 · 행 확장 · 총결산 · K-Pop · 항목 페이지 · 빈 결과/404 캡처.
- 저장소 전체 `GENRANK_API_KEY`/`grk_` 미노출 grep 확인 · 홈 HTML에 키 없음 · 스냅샷 JSON은 서버에서만 읽음.
- 배포 후 라이브 검증 `node projects/genrank-geo-rx-research/livecheck12.mjs` — **41/41 ✓** (Vercel `success`, 홈 HTML 250,315바이트 · `og-v12.png` 절대 URL · SSR GenRank 링크 14+ · 항목 페이지 링크 14 · 뉴스감 1위 · 대조 카드 2장 · 뉴스 환산 · 바로 할 일 4버튼 · 위키 실시간 14/14 · 업종 동적 OG · 항목 고유 title/description/og:image · 스크린샷 15장 200). 실배포 캡처 `v12-live-desktop.png`·`v12-live-desktop-lead.png`·`v12-live-mobile.png`를 `docs/screenshots/`·`public/screenshots/`·`downloads/`에 저장했습니다.

## v12에서 새로 만들거나 바꾼 파일
- **바꾼 파일**: `src/components/bubble/BubbleBoardView.tsx`(v10.1 대조 카드 2장 + 뉴스감 한 줄 스트립 + 뉴스 환산 + 항목 페이지 링크 + 순위표 노출) · `src/components/bubble/RowActions.tsx`(리드문 복사 버튼·패널 추가, 모바일 짧은 라벨) · `src/lib/bubble.ts`(`newsConversionLine()`) · `src/app/page.tsx`(작품명·`og-v12.png`·동적 업종 metadata 문구) · `src/app/layout.tsx`(v12 명칭·JSON-LD) · `src/app/bubble/[category]/[entity]/page.tsx`(절대 og:image·조사 처리·metadataBase) · `public/og-v12.png`(신규 1200×630).
- **삭제**: `src/components/bubble/BalanceScale.tsx` · `src/components/bubble/ScaleReceipt.tsx` (v11 저울·영수증 — 첫 화면을 가리지 않도록 제거).
- **새 스크립트**: `projects/genrank-geo-rx-research/{verify12,e2e12,livecheck12,shots-live12,make-og12,geom12}.mjs`.
- **캡처**: `public/screenshots/v12-*.png` = `docs/screenshots/v12-*.png`.

## 데이터 사용 원칙
- Wikimedia 조회수는 **사람들의 관심을 보여 주는 대리 지표**(한국어 위키백과 문서 읽기)이며 실제 검색량과 다릅니다. 위키 문서가 없거나 동음이의로 특정할 수 없는 항목은 억지로 추정하지 않고 “위키 집계 제외”로 표시합니다.
- **뉴스 환산·오늘의 뉴스감 1위·복붙용 리드문·제목 3안은 모두 실측 응답으로 서버·브라우저에서 계산**하며, 특정 항목을 하드코딩하지 않습니다. 전 업종 계산은 스냅샷(2026-12-21) 기준임을 화면에 표기합니다.
- GenRank.com 데이터·화면 출처 표기. API 키는 서버 환경변수에만 두며 클라이언트 번들·HTML·README에 노출하지 않습니다.
- 빈 결과(없는 업종)·위키 집계 제외·Wikimedia 폴백·GenRank 스냅샷 폴백·API 한도 안내를 화면에 표시합니다.
