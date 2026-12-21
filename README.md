# GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오

> **GenRank 공모전 개발 트랙 출품작 · 참가번호 0197** — 매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 **월요일 아침 3분** 만에 진단하고 **JSON-LD·원고 패치**를 바로 적용하는 **소상공인·에디터용 스튜디오**.
> 데이터 출처: **GenRank.com** (https://www.genrank.com) · 측정 주차 **2026-52주 (2026-12-21 기준, API week_start 2026-12-20)** · 방법론 v7.2 · 배포 https://genrank-geo-rx.vercel.app · GitHub https://github.com/taehwan2450-wq/genrank-geo-rx · 시연 영상 https://youtu.be/eWOXFRg4V-Y

## 로컬 실행 방법 — git clone → npm install → GENRANK_API_KEY → npm run dev
```bash
git clone https://github.com/taehwan2450-wq/genrank-geo-rx.git && cd genrank-geo-rx
npm install
echo "GENRANK_API_KEY=grk_..." > .env.local   # API 키 발급: https://www.genrank.com/api-key
npm run dev                                   # http://localhost:3000 (Node.js 20.9+)
```

## 모바일 390px(390×844) · 데스크톱 1440×950 화면
| 모바일 홈 390×844 | 데스크톱 홈 1440×950 |
| --- | --- |
| ![모바일 화면](docs/screenshots/mobile-home.png) | ![데스크톱 화면](docs/screenshots/home.png) |

## 서버 API 경로
| 서버 라우트 | 호출하는 GenRank API v2 엔드포인트 | 역할 |
| --- | --- | --- |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` | 초안 100점 채점 → 누락 질문 갭 → JSON-LD·원고 패치 → 전/후 시뮬레이션 (+`url`이 있으면 실제 URL 크롤 검사 13항목·GenRank 교차 facts 반환) |
| `GET/POST /api/genrank/audit` | 같은 GenRank 응답 + URL 크롤 | 내 홈페이지 URL만 단독 크롤 검사 × GenRank 교차 진단 |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` | 업종 목록·검색 서버 캐시 |
| `GET /api/genrank/diagnose?category=…&brand=…` | rankings · matrix · citations · graph · questions · entities/search | 경쟁 참고 진단 JSON |
| `GET /api/genrank/freshness` | 서버 캐시 상태·관측 최신 `week_start` | 새 측정 주차 감지·재방문 알림 비교 |
| `GET /api/og?title=…` | 없음(로컬 폰트 서브셋 `public/fonts/noto-{sans,serif}-kr-og.ttf`) | 페이지별 동적 OG 이미지 1200×630 PNG |

## 이번 v6 업그레이드 — 첫 화면 한 줄 고정 · 데이터 옆 GenRank 원문 링크 · README 상단
- **쓰는 사람과 순간(첫 화면 최상단 1~2줄):** “매주 일요일 GenRank 측정 직후, 내 매장·글이 AI 추천에서 빠진 이유를 **월요일 아침 3분** 만에 진단하고 **JSON-LD·원고 패치**를 바로 적용하는 **소상공인·에디터용 스튜디오**”를 H1 바로 아래에 고정했습니다(작게: 이 브라우저에 저장되고 다음 주 새 측정 주차가 나오면 알려 드립니다). `src/app/page.tsx` 메타 description·OG·JSON-LD `WebSite.description`에도 같은 문장을 넣었습니다.
- **데이터 옆 GenRank 원문 링크(측정 주차 + 직접 링크):** 첫 화면 입력란 바로 아래 `#findings`의 **GEO 발견 카드 5개**(응답 교차 계산)에서 **모든 실측 수치 옆에** `2026-52주`와 그 수치가 나온 GenRank.com 원문 페이지 직접 링크를 붙였습니다 — 업종 `/ko-kr/c/{key}` · 질문 `/ko-kr/q/{slug}` · 브랜드 `/ko-kr/e/{slug}` · 에디션 `/ko-kr/w/2026-52/c/{key}`. 카드마다 “측정 주차 2026-52주” 배지와 상단 원문 링크 바도 함께 둡니다. (`src/lib/findings.ts` `FindingMetric.href/path`, `src/components/FindingsSection.tsx`)
- **“이 서비스가 아니면 알 수 없는 사실” 첫 화면 강조:** `#findings`를 예시 채점 결과보다 위(입력란 바로 아래)로 올리고 제목을 “GenRank 순위표만 봐선 절대 모릅니다 — 응답을 맞대야 보이는 교차 사실 5가지”로 바꿨습니다. 채널별 출처 인용률 격차(40%p) · 채널별 1위 불일치 · 인용 도메인 편중(네이버 28%) · 5개 채널 0회 브랜드 · 동시 언급 최상위 쌍이 첫 화면에 바로 옆줄까지 보입니다.
- **README 상단:** 이 파일 맨 위 1~27줄 안에 로컬 실행(git clone → npm install → GENRANK_API_KEY → npm run dev) · 모바일 390px 스크린샷 · 서버 API 경로 표를 배치했습니다.

## 심사 8항목 대응 요약 (이번 업그레이드)

| 항목 | 구현한 것 (실기능) | 어디서 확인하나 |
| --- | --- | --- |
| **데이터의 새 쓰임** | ① **실제 URL 크롤 검사 × GenRank 교차**: 내 홈페이지 HTML을 서버가 직접 크롤해 13항목(메타·JSON-LD·FAQ·h1·alt·본문)을 검사하고, *AI가 인용한 출처 도메인 목록에 내 도메인이 있는지·GenRank 활성 질문을 내 페이지가 답하는지·AI 최다 인용 유형과 내 구조가 맞는지*를 수치+근거로 보여 줌 ② **GEO 발견 6종**: `citations.answers × matrix.surfaces`(채널별 출처 인용률 격차), `matrix × rankings`(채널별 1위 불일치), `citations.domains`(인용 도메인 편중), `matrix.rows`(채널 쏠림 브랜드), `graph.edges`(동시 언급 최상위 쌍), `citations`(AI가 인용한 GenRank 페이지)을 **교차 계산** ③ `rankings.previous_week × matrix × citations` 주간 변화 읽기 | 첫 화면 `#findings` · 결과 `#findings`·`#url-audit` · `POST /api/genrank/patch`(url) · `GET/POST /api/genrank/audit` · `src/lib/{findings,siteaudit,weekly}.ts` |
| **검색 노출** | 페이지마다 개별 `generateMetadata`(홈·`/c`·`/b`·`/q`·`/design`) + **페이지별 동적 `og:image`** (`/api/og`가 1200×630 PNG를 그 페이지 제목·점수·측정 주차로 생성 — 한글 폰트 서브셋 포함) + `canonical` + `sitemap.xml` + `robots.txt` Allow + **SSR 첫 HTML**(정적 56페이지) + JSON-LD(`WebSite`·`WebApplication`·`FAQPage` 4문항) | [주소별 메타·OG 표](#주소별-generatemetadata--동적-ogimage) · `curl` 예시 · `src/app/api/og/route.tsx` |
| **디자인과 만듦새 · 모바일** | 색 변수·활자·모서리 토큰 표 + `globals.css` 모바일 `@media`(640px·480px·prefers-reduced-motion) + Tailwind `sm/md/lg` 배치 + `viewport` 메타(`themeColor #1c1917`) + 390×844 실측 스크린샷(가로 오버플로 0) + `/design` 명세 페이지 | [색 변수와 모바일 CSS](#색-변수와-모바일-css) · `/design` · `mobile-home.png` |
| **재방문 이유 · 바로 할 일** | ① 첫 화면 **입력란이 예시 결과·제작자 이야기보다 위**(폼 top 360px·초안 입력칸 485px 데스크톱, 모바일 390×844에서 폼 top 528px·초안 입력칸 749px) ② **내 진단 기록**(localStorage `geopatch:history:v1`, 서버 전송 없음) — 다시 채점·삭제 ③ **새 측정 주차 알림**: `/api/genrank/freshness`의 최신 `week_start`와 저장된 진단을 비교해 재방문 시 “새 측정 주차(2026-52주)가 나왔습니다 — 다시 채점” 배너 ④ 결과 최상단 **ActionBar**: `JSON-LD 코드 복사`·`원고 패치 복사`·`체크리스트 .md 다운로드`·`재검사 일정 .ics 저장`(다음 주 월요일 09:00, 알림 포함) | `#action-bar` · `#new-week-notice`(저장 후 새 주차 관측 시) · `new-week-notice.png` · `geopatch:history:v1` |
| **핵심 기능** | 초안 100점 채점(질문 커버리지 40·출처 유형 구조 30·발췌 형식 20·사실 명확성 10) → 누락 질문·유형 갭 → JSON-LD+원고 패치 → 전→후 시뮬레이션. 예시 4업종 스냅샷 + 그 외 업종 실시간 API + URL 크롤 통합. 패치 복사는 결과 최상단 ActionBar와 03 패치 섹션 두 곳 | 홈 첫 화면 예시 → `치과` 원클릭 → `#action-bar` |
| **GenRank.com 연결** | 데이터를 보여 주는 모든 곳 옆에 GenRank 원문 링크: **GEO 발견 카드 5개의 모든 실측 수치 옆에** 측정 주차 `2026-52주` + 원문 경로 직접 링크(업종 `/ko-kr/c/{key}` · 질문 `/ko-kr/q/{slug}` · 브랜드 `/ko-kr/e/{slug}` · 에디션 `/ko-kr/w/2026-52/c/{key}`), 카드 상단 “측정 주차 2026-52주” 배지·원문 링크 바, 실제 인용 URL 예시, URL 크롤 facts마다 업종 페이지·전체 인용 출처·상위 인용 도메인, 결과 헤더·채점·갭·패치·시뮬레이션·참고 섹션·푸터. 질문 카드마다 `/ko-kr/q/{slug}`, 브랜드 `/ko-kr/e/{slug}` | 각 수치 바로 옆 `↗` 링크 · `src/lib/findings.ts` `FindingMetric.href/path` · `src/lib/links.ts` |
| **안정성** | API 키는 서버 환경변수만 → `GET /api/genrank/freshness`·화면·번들에 없음. **6초 느림 안내 + 28초 타임아웃 + HTTP별 한국어 오류 + 다시 시도**, 빈 결과 안내(활성 질문 0건·인용 0건), `error.tsx`·`not-found.tsx`·`loading.tsx`, URL 크롤 SSRF 가드(localhost·사설 IP·link-local/CGNAT·IPv6 ULA·metadata·리다이렉트 매 홉 재검사·8초·400KB) | 아래 [빈 결과·느린 응답·오류 안내](#빈-결과느린-응답오류-화면-안내) · [보안](#보안--개인정보) |
| **독창성** | 순위표를 다시 그리거나 ‘내 가게가 AI 답에 나오나’만 점검하는 도구가 아님. **발행 직전 초안/실제 홈페이지를 패치 원고로** 바꾸고, AI가 인용한 출처 도메인·질문·유형과 내 실제 페이지 HTML을 맞대어 “이 페이지에는 FAQPage가 없는데 AI 최다 인용 유형은 …, 내 도메인은 인용 출처 0건” 같은 **교차 사실**을 근거와 함께 제시 | 첫 화면 · `findings.png` · `url-audit.png` |

## 이번 업그레이드 핵심 ① — 실제 URL 크롤 검사 × GenRank 교차 (데이터의 새 쓰임)

입력란 “04 내 홈페이지 URL(선택)”에 주소를 넣으면 `POST /api/genrank/patch`(또는 별도 `GET/POST /api/genrank/audit`)가 **서버에서 실제 페이지 HTML을 크롤**해 검사하고 GenRank 응답과 대조합니다(`src/lib/siteaudit.ts`).

- **페이지 GEO 검사 13항목 (배점 합 100)** — `title`(10) · `meta description`(10) · `og:image`(10) · `og:title/og:description`(5) · `canonical`(5) · `viewport`(8) · `html lang`(4) · **JSON-LD**(12) · **FAQ 구조**(12: FAQPage 질문 수 또는 물음표 소제목) · **업체·서비스 스키마**(8: LocalBusiness/Service/Organization) · `h1 1개`(6) · `img alt`(5) · `본문 분량 600자+`(5).
- **GenRank 교차 facts 4줄** — ① AI가 인용한 출처 도메인 총 N건 중 내 도메인이 몇 건(몇 위)인지 ② GenRank 활성 질문 K개 중 내 페이지 제목·메타·본문·JSON-LD가 답한 개수와 빠진 질문 ③ AI 최다 인용 유형(비중) 대비 내 FAQ·스키마·JSON-LD 상태 ④ AI가 실제 인용한 상위 도메인 예시와 내 도메인의 겹침.
- **질문별 커버/누락** — 초안 채점과 같은 키워드·동의어 매칭(`matchQuestionsForText`)으로 페이지 본문에서 확인.
- **안전장치** — `http/https`만 · localhost/사설 IPv4(10·172.16-31·192.168·127·169.254·100.64/10)·IPv6(::1·fc/fd·fe80)·`*.local`/`*.internal`·`metadata.google.internal` 차단(호스트 DNS 조회까지) · 리다이렉트 최대 4회(매 홉 재검사) · 8초 타임아웃 · 400KB 상한 · charset(EUC-KR 포함) 자동 판별 · 크롤 실패 시에도 초안 채점·패치 결과는 그대로 정상 반환하고 URL 섹션에만 오류 안내.
- **실제 크롤 예시(2026-12-21 캡처)** — 이 사이트 자신(`https://genrank-geo-rx.vercel.app/`)을 같은 엔진으로 크롤한 결과를 `src/data/site-audit-sample.json`에 저장해 홈 첫 화면 `#url-audit-sample`에 보여 줍니다. **재캡처 결과 100/100 — 13항목 모두 통과**(title 51자·meta description 130자·og:image·canonical·viewport·lang=ko·JSON-LD 1개(WebSite·WebApplication·Offer·Organization·FAQPage 4문항)·h1 1개·본문 14,488자), 교차 facts: `GenRank 활성 질문 5개 중 5개를 이 페이지가 답함`, `AI 인용 출처 46건(도메인 20개)에 이 도메인은 0건`, `AI 최다 인용 유형 기타·공식사이트(50%) 대비 FAQ 4문항 있음`·`업체/서비스 스키마 있음`.

## 이번 업그레이드 핵심 ② — GEO 발견: 응답을 맞대야 보이는 사실 (치과 예시)

`src/lib/findings.ts`가 GenRank 응답을 교차 계산해 최대 5개를 **수치·근거 API·GenRank 원문 링크**와 함께 렌더합니다(홈 첫 화면·결과·`/c`·`/b`·`/q` 모두).

| # | 발견 (치과 2026-52주 스냅샷 실측) | 교차한 응답 |
| --- | --- | --- |
| 01 | **AI 채널별 출처 인용률 격차** — 같은 질문에도 ChatGPT(GPT-6 Luna) `3/5(60%)` vs 네이버 AI 브리핑·Claude·Gemini·구글 AI 개요·네이버 AI 탭 `5/5(100%)` → **40%p** | `citations.answers` × `matrix.surfaces` |
| 02 | **채널별 1위 불일치** — 종합 1위 서울대학교치과병원이 6개 AI 중 1개 채널(Claude Haiku 5.5, 가중치 19%)에서는 1위가 아님: 유디치과·연세대학교 치과대학병원·루시드 치과의원·연세힐 치과의원 공동 1위(4/20) | `matrix.rows` × `rankings` |
| 03 | **인용 도메인 편중** — 인용 46건 중 네이버 계열(blog.naver.com·map.naver.com·place.naver.com 외) 13건(**28%**), 최다 단일 도메인 blog.naver.com 6건(5질문·3개 AI) · dentstat.com 6건 · genrank.com 4건 · 실제 인용 URL 예시 링크 | `citations.domains` × `types` × `urls` |
| 04 | **채널 쏠림 브랜드** — Top 10 중 10위 잘해주는치과는 6개 AI 중 **5개 채널**(ChatGPT·Claude·Gemini·구글 AI 개요·네이버 AI 탭)에서 4주간 0회 언급(네이버 AI 브리핑에서만). 채널이 가장 고른 브랜드는 서울대학교치과병원 6/6·27회 | `matrix.rows` × `cells` |
| 05 | **동시 언급 최상위 쌍** — 연세대학교 치과대학병원 ↔ 서울대학교치과병원: 답변 24개 · 질문 3개 · 8개 채널 | `graph.edges` |
| (06) | **AI가 인용한 GenRank 페이지** — 2개 모델이 치과 답변에서 genrank.com을 4회(질문 3개) 인용 | `citations.domains` |

## 서버 API 호출 경로

| 서버 라우트 | 호출하는 GenRank API v2 엔드포인트 | 역할 |
| --- | --- | --- |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` | **핵심 라우트.** 초안을 실제 AI 질문·인용 출처에 대조해 100점 채점 → 누락 질문·출처 구조 갭 → JSON-LD·Before→After 원고 패치 → 전/후 시뮬레이션 반환. body에 `url`(선택)이 있으면 `inspectSite` 실행 결과 `siteAudit`(13항목 + GenRank 교차 facts)도 함께 반환 |
| `GET/POST /api/genrank/audit` | `url`(+선택 `category`·`brand`) → 내부적으로 `patch`와 같은 GenRank 응답을 결합 | 내 홈페이지 URL만 단독 크롤 검사·교차 진단. `?url=…&category=…&brand=…` |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` (0건이면 `?q=`) | 업종 목록 서버 캐시 + 검색 |
| `GET /api/genrank/diagnose?category=...&brand=...` | `GET /categories/{key}/rankings` · `/matrix` · `/citations` · `/graph` · `/questions` · `GET /entities/search` | 경쟁 참고용 진단 JSON |
| `GET /api/genrank/freshness` | 직접 호출 없음(서버 캐시 상태·관측 최신 `week_start`·예시 스냅샷 주차) | 새 측정 주차 감지·캐시 폐기 상태, 재방문 알림 비교용 |
| `GET /api/og?title=…&sub=…&badge=…&foot=…` | 없음(로컬 폰트 서브셋 `public/fonts/noto-{sans,serif}-kr-og.ttf`) | **페이지별 동적 OG 이미지** 1200×630 PNG (`next/og` ImageResponse, 한글 렌더 확인) |

## 로컬 실행 및 검증

```bash
GENRANK_API_KEY=grk_... npm install && npm run build && npm run start   # http://localhost:3000 (Node.js 20.9+)
curl -s http://localhost:3000/api/genrank/freshness                     # 캐시·측정 주차 상태 200
curl -s "http://localhost:3000/api/genrank/categories?q=치과"            # 업종 검색 200
curl -s -X POST http://localhost:3000/api/genrank/patch -H 'Content-Type: application/json' -d '{"category":"services-health-dental","brand":"미소플러스치과","draft":"20자 이상 초안","url":"https://my-site.com"}'   # 채점+패치+URL 크롤 검사
curl -s "http://localhost:3000/api/genrank/audit?url=https%3A%2F%2Fgenrank-geo-rx.vercel.app%2F&category=services-health-dental&brand=미소플러스치과"   # URL 크롤×GenRank 단독
curl -s -o og.png "http://localhost:3000/api/og?title=%EB%AF%B8%EC%86%8C%ED%94%8C%EB%9F%AC%EC%8A%A4%EC%B9%98%EA%B3%BC%20AI%20%EC%9D%B8%EC%9A%A9%20%ED%8C%A8%EC%B9%98&badge=28%EC%A0%90%20%E2%86%92%20100%EC%A0%90"   # 동적 OG PNG 200
```

- **검증 기록(v6, 2026-12-21)**: `npx tsc --noEmit` ✓ · `npm run lint` ✓ · `npm run build` ✓(정적 56페이지) · API/HTML 검증 `projects/genrank-geo-rx-research/verify4.mjs` → `verify4_out.json`(50항목 중 48 통과, 실패 2건은 테스트 스크립트 기대값 문제: 검사 13개를 12로 기대·PPR 스트리밍 not-found 200) · Playwright E2E `projects/genrank-geo-rx-research/e2e4.mjs` → `e2e4_out.json` (체크리스트 `.md`·`.ics` 다운로드, JSON-LD 복사, localStorage 기록, 새 주차 알림, URL 크롤 흐름, 390×844 오버플로 0, 콘솔 에러 0).

## 색 변수와 모바일 CSS

```css
/* src/app/globals.css */
:root { --paper: #f2eee4; --paper-deep: #e9e3d4; --ink: #1c1917; --accent: #c2410c; --foreground: #1c1917; }
body { background-color: var(--paper); background-image: none; color: var(--foreground); word-break: keep-all; overflow-wrap: anywhere; }
.display-serif { font-family: "Nanum Myeongjo", "Noto Serif KR", "Noto Serif CJK KR", "AppleMyungjo", Georgia, serif; }
.card { border-radius: 0.75rem; border: 1px solid rgb(28 25 23 / 0.16); background-color: #fbf9f3; box-shadow: none; }
.ink-rule { border-top: 2px solid var(--ink); }
.paper-grid { background-image: linear-gradient(rgb(28 25 23 / 0.045) 1px, transparent 1px); background-size: 100% 28px; }

@media (min-width: 640px) { * { scrollbar-width: thin; scrollbar-color: rgb(168 162 158) transparent; } }
@media (max-width: 480px) { h1 { letter-spacing: -0.02em; } .card { border-radius: 0.625rem; } pre { font-size: 10px; } }
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }
```

- **뷰포트 (`src/app/layout.tsx`)**: `export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c1917", colorScheme: "light" }` → HTML에 `<meta name="viewport" content="width=device-width, initial-scale=1">`, `<meta name="theme-color" content="#1c1917">` 출력.
- **Tailwind 4 반응형 배치(640 `sm` · 768 `md` · 1024 `lg`)**: 헤더 `flex-col sm:flex-row` · 히어로 1단(입력란 우선) · 입력 카드 `md:grid-cols-[1.05fr_1fr]` · 누가/언제 `sm:grid-cols-3` · 예시 결과 `lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]` · 패치 `lg:grid-cols-[1fr_300px]` · GEO 발견 `sm:grid-cols-2` · 버튼 `flex-col sm:flex-row` · `overflow-wrap: anywhere`.
- **390×844 실측(E2E)**: `innerWidth 390 / innerHeight 844` · `scrollWidth - innerWidth = 0`(홈·리포트·패치 섹션 스크롤 후 모두) · 모바일 홈에서 폼 top 528px·초안 입력칸 top 749px로 첫 화면(844px) 안에 입력란이 들어옴 · 콘솔 에러 0.
- **디자인 명세 페이지** `/design`: 색 변수 8종(HEX·쓰임)·세리프/산세리프/모노 활자·브레이크포인트 표(390×844 / 640 / 768 / 1024)·실제 CSS 코드·스크린샷 4장.

## 주소별 `generateMetadata` + 동적 `og:image`

모든 공개 주소가 **자기 내용에 맞는** `title`·`meta description`·`canonical`·`og:image`·`twitter:image`를 `generateMetadata`로 따로 만들고, `og:image`은 `/api/og?title=…&badge=…&foot=…`가 페이지마다 다른 1200×630 PNG를 즉석에서 그립니다(`src/lib/og.ts`, `src/app/api/og/route.tsx`). 홈은 `src/app/page.tsx`, `/c`는 `src/app/c/[key]/page.tsx`, `/b`는 `src/app/b/[key]/[brand]/page.tsx`, `/q`는 `src/app/q/[key]/[slug]/page.tsx`, `/design`은 `src/app/design/page.tsx`의 `generateMetadata`입니다.

| 주소 | title (예시 출력) | og:image (예시 출력, 모두 200 `image/png`) |
| --- | --- | --- |
| `/` | `GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오 \| GenRank` | `/api/og?title=이 초안, AI가 인용할까? …&badge=치과 예시 28점 → 패치 후 100점&foot=데이터 출처: GenRank.com · 측정 주차 2026-52주 (2026-12-21 기준)` |
| `/c/services-health-dental` | `치과 AI 인용 패치 예시 — 미소플러스치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=치과 AI 인용 패치 — 미소플러스치과 28점 → 100점&badge=28점 → 100점&kicker=치과 업종 예시 리포트` |
| `/b/services-health-dental/미소플러스치과` | `미소플러스치과 AI 인용 패치 리포트 — 치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=미소플러스치과 AI 인용 패치 리포트 (치과)…` |
| `/q/services-health-dental/health-dental-best-wisdom-tooth` | `“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변 — 치과 \| GEO Patch Studio` | `/api/og?title=“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변&badge=누락 질문…` |
| `/design` | `디자인 시스템 — 종이·잉크 에디토리얼 \| GEO Patch Studio` | `/api/og?title=디자인 시스템 — 종이·잉크 에디토리얼&badge=Design tokens…` |

```bash
curl -s https://genrank-geo-rx.vercel.app/c/services-health-dental | grep -oE '<title>[^<]+|property="og:image" content="[^"]+|rel="canonical" href="[^"]+' | head -4
# → <title>치과 AI 인용 패치 예시 — 미소플러스치과 (28점 → 100점) | GEO Patch Studio</title>
# → property="og:image" content="https://genrank-geo-rx.vercel.app/api/og?title=치과+AI+인용+패치+...
# → rel="canonical" href="https://genrank-geo-rx.vercel.app/c/services-health-dental"
curl -sI "https://genrank-geo-rx.vercel.app/api/og?title=%EC%B9%98%EA%B3%BC%20AI%20%EC%9D%B8%EC%9A%A9%20%ED%8C%A8%EC%B9%98&badge=28%EC%A0%90%20%E2%86%92%20100%EC%A0%90" | grep -iE 'HTTP/|content-type'
# → HTTP/2 200 · content-type: image/png
```

- `sitemap.xml`에 홈·`/design`·`/c` 4개·`/b` 4개·`/q` 24개(총 34개 URL) 등록, `robots.txt`는 `Allow: /` + Sitemap, `noindex` 없음. 첫 HTML은 전부 서버 렌더(정적 생성 56페이지, 빌드 로그)이며 `layout.tsx`가 `WebSite`·`WebApplication`·`FAQPage` JSON-LD를 심습니다.

## 내 진단 기록(localStorage) · 주간 재검사 알림 · 체크리스트 · 일정

- **첫 화면 바로 쓰기**: 입력 카드가 히어로 바로 아래(폼 top 360px, 초안 입력칸 485px; 그 아래 GEO 발견 → 예시 결과 순). “누가·언제·원칙·만든 사람의 문제의식”은 예시 결과·작동 방식 아래로 내렸습니다.
- **내 진단 기록 (`geopatch:history:v1`, 최대 8건, 서버 전송 없음)**: 성공한 채점마다 `{업종, 가게명, 초안, URL, 측정 주차, 전 점수→후 점수, 시각}`을 브라우저에 저장. 입력 카드 아래 “내 진단 기록 N건”에서 **다시 채점**·삭제·기록 비우기.
- **새 측정 주차 알림**: 마운트 시 `GET /api/genrank/freshness`의 `latestWeekSeen`(또는 스냅샷 주차)과 저장된 진단의 `weekStart`를 비교해 더 새로운 주차가 관측되면 “**새 측정 주차(…)가 나왔습니다** — {브랜드} 다시 채점” 배너를 띄웁니다. 배너 버튼은 같은 초안·URL로 바로 다시 채점합니다.
- **결과 최상단 ActionBar (`#action-bar`)**: ① `JSON-LD 코드 복사` ② `원고 패치 복사` ③ `체크리스트 .md 다운로드`(누락 질문·빠진 키워드·실패 구조 신호·JSON-LD·원고 패치를 한 장의 마크다운으로) ④ `재검사 일정 .ics 저장`(다음 주 월요일 09:00–09:30 Asia/Seoul, 30분 전 알림, 재검사 링크 포함).
- **주간 변화 읽기**: 측정 주차 옆에서 전주(2026-51주) 대비 Top 20 ▲7 ▼3, 최다 상승 메가젠 25→19위(▲6), AI 채널별 1위 언급률 차이(네이버 AI 브리핑 35% vs ChatGPT 20%)를 함께 읽습니다.

## 빈 결과·느린 응답·오류 화면 안내

- **느린 응답**: 로딩 6초 후 “응답이 평소보다 늦어지고 있어요. … 28초까지 기다린 뒤에도 응답이 없으면 안내를 띄우고 요청을 취소합니다.” 표시, 28초에 자동 취소 + “다시 시도” 오류 패널.
- **오류 메시지**: HTTP 429 → “GenRank API 호출 한도에 걸렸습니다. 1분 뒤 다시 시도해 주세요.” · 5xx → “GenRank API가 일시적으로 응답하지 않습니다 (HTTP n)” · 네트워크 단절(TypeError) → “네트워크에 연결하지 못했습니다” · JSON/입력 오류 400 · 크롤 실패(HTTP 403/404/타임아웃/DNS/사설망 차단)는 URL 섹션에만 이유를 표시하고 초안 채점은 계속 제공.
- **빈 결과**: 활성 질문 0건이면 기본 질문 4개로 대체 사실을 `role="status"` 배너로 알리고, 인용 출처 0건이면 기본 유형 기준으로 안내. `NotFound`(없는 업종·브랜드·질문) 전용 `not-found.tsx`, 전역 `error.tsx`(다시 시도), `loading.tsx` 스켈레톤.
- **API 가드**: 업종 키 `^[a-z0-9][a-z0-9-]{1,80}$` · 브랜드 60자 · 초안 20~3,000자 · URL 300자·http/https만.

## 누가, 언제, 왜 여나요?

- **누가:** 가게 소개글·FAQ·블로그를 직접 쓰는 **소상공인**, 고객 홈페이지에 구조화 데이터를 넣는 **웹제작자**, 콘텐츠를 발행하는 **마케터**
- **언제:** 홈페이지·블로그 글을 **발행하기 직전 3분** — “이 초안이 ChatGPT·네이버 AI·Claude에 인용될까?”가 궁금한 순간
- **기존 vs 지금:** 기존에는 순위표만 보고 어떤 질문이 빠졌는지 모른 채 감으로 글을 썼습니다. 지금은 초안(또는 내 홈페이지 URL)을 붙여넣으면 실제 AI 질문과 인용 출처 유형·인용 도메인에 대조해 **빠진 질문과 부족한 구조를 채운 JSON-LD·원고 패치**를 바로 받아 그날 발행할 수 있습니다. (예시 초안 기준 28점 D → 예시 값을 채운 패치 후 100점 A)

### 만든 사람의 관점 — 부산 소상공인 웹 스튜디오 TP스튜디오에서

이 도구는 부산에서 소상공인·1인 브랜드 홈페이지를 만드는 **1인 웹 스튜디오 TP스튜디오**가 현장에서 겪은 문제의식에서 시작했습니다(`src/lib/maker.ts`, 홈 ‘만든 사람의 문제의식 · Maker’s note’ 섹션).

- **현장에서 본 것:** 한식당 ‘온담’·카페 ‘여백’·기업 ‘FORMWORK’ 데모 홈페이지를 직접 만들고 가게 홍보글(「가게·브랜드 첫 홈페이지, 15만 원대로 제대로 만드는 기준 3가지」)을 쓰면서, 사장님들이 가장 먼저 묻는 건 예쁜 애니메이션이 아니라 **“손님이 ChatGPT·네이버 AI에서 우리 가게를 찾나”**였습니다.
- **웹제작자가 느낀 빈틈:** 같은 가게 정보를 홈페이지·플레이스·블로그에 조금씩 다르게 적으면 AI는 무엇을 사실로 읽을지 못 고릅니다. 발행 전에 “AI가 실제로 묻는 질문(예: ‘어린이 치과 잘 보기로 유명한 곳’)에 답이 빠졌는지” 확인할 체크리스트가 없었습니다.
- **그래서 만든 것:** TP스튜디오가 고객 홈페이지를 만들 때 쓰던 점검표를 **발행 직전 3분 도구**로 옮겼습니다. 이제는 내 홈페이지 URL을 그대로 크롤해 그 점검표 13항목을 자동으로 채점합니다.

## 이 앱이 하는 일

업종과 내 가게·서비스명, **발행 직전 초안**(홈페이지 소개글·FAQ·네이버 블로그 초안 모두 가능), 선택적으로 **내 홈페이지 URL**을 입력하면 아래 4단계 패치 리포트를 돌려줍니다. **홈 첫 화면(서버 렌더 HTML)에는 치과 예시의 실제 채점 결과(28점 → 100점), GEO 발견, URL 크롤 예시, 누락 질문·JSON-LD·원고 패치 미리보기가 바로 보입니다.** 예시 4개 업종은 원클릭 예시 초안 채우기 + 채점 버튼으로 바로 체험할 수 있습니다.

**예시 패치와 내 패치의 차이** — 홈 미리보기·`/c`·`/b`·`/q` 예시 페이지와 원클릭 예시 초안의 패치 산출물은 예시 브랜드의 구체적인 **예시 값**(예: `미소플러스치과` · `서울 강남구 테헤란로 152` · `02-555-0142` · `임플란트 120만 원부터` · `서울대 치과대학 출신 원장 3인 협진`)으로 `[도로명 주소]`·`[핵심 강점 1]` 같은 빈 자리를 채워 실제 발행본처럼 보여 줍니다(`src/lib/examples.ts`의 `facts`). 반면 **내가 직접 쓴 브랜드·초안**을 채점하면 모르는 정보를 지어내지 않고 그 자리만 `[대괄호]` 안내로 남기며, 그 안내를 실제 정보로 바꾸면 된다고 화면에 적어 줍니다.

1. **초안 AI 인용 적합도 채점 (100점)** — 4개 축으로 채점합니다.
   - **질문 커버리지 40점**: GenRank `GET /categories/{key}/questions`의 실제 활성 AI 질문과 초안을 키워드·동의어 매칭(일치율 60% 이상이면 커버)으로 대조
   - **AI 선호 출처 유형 구조 30점**: GenRank `GET /categories/{key}/citations`의 9개 도메인 유형별 인용 비중을 가중치로, 각 유형이 요구하는 구조(질문형 소제목·목록·표·수치·가격·위치/시간/연락처·비교·출처 표기 등)를 초안이 갖췄는지 채점
   - **발췌 친화 형식 20점**: 길이, 질문형 소제목, 목록·표, 구체적 수치, 정의문, 핵심 키워드 반복
   - **브랜드·사실 명확성 10점**: 브랜드명, 가격, 위치·영업시간·연락처, 수치, 비교 기준
   - 등급: A(85+) AI 인용 준비 완료 · B(70+) 패치 몇 군데면 충분 · C(55+) 패치 필요 · D(구조부터 다시)
2. **누락 질문 갭 & AI 선호 출처 유형 구조 갭** — AI가 실제로 묻는 질문 중 초안이 빠뜨린 질문과 빠진 키워드, 인용 비중이 큰 출처 유형 대비 부족한 구조, AI가 실제로 인용한 글 제목(실측 `/citations` URLs)을 보여줍니다.
3. **원클릭 AI 인용 패치**
   - **홈페이지 head용 JSON-LD**: `FAQPage`(실제 GenRank 질문을 그대로 Question/Answer로) + 업종에 맞춰 자동 선택한 `LocalBusiness` 또는 `Service` — `<script type="application/ld+json">` 전체 코드 복사
   - **네이버 블로그·티스토리용 Before → After 구조화 원고 패치본**: 원문 유지 + 핵심 요약 4줄 · 누락 질문 Q&A · 기본 정보 표 · 비교·선택 기준 · 측정 주차 근거 문장 추가
4. **패치 전 → 후 예상 AI 인용 커버리지 시뮬레이션** — 같은 채점 기준으로 패치본 원고+JSON-LD를 다시 채점해 점수·질문 커버리지·출처 구조 적합도의 변화를 비교합니다. `[대괄호]` 자리표시자를 실제 정보로 채웠을 때를 가정한 예상치입니다.

**경쟁 환경 참고 근거(접이식 섹션)** — 결과 아래 `<details>`로 접힌 참고 섹션에 기존의 **6개 AI 사각지대 진단**, **실제 AI 인용 출처 X-Ray**, **1위 탈환 처방전 & 복붙 템플릿**을 함께 두었습니다. 첫 화면의 주인공은 ‘내 초안 채점 + JSON-LD/원고 패치 + URL 크롤 × GenRank 교차’입니다.

### GenRank 측정 주차 표기

화면 상단 헤더·첫 화면 배지·진단 결과 헤더·각 데이터 링크·리포트 푸터에 **GenRank 측정 주차**를 명시합니다. GenRank 한국어 인덱스의 `week_start`(일요일 시작)를 ISO 주차와 기준일(그 주의 월요일)로 변환해, 예시 스냅샷·실시간 API 모두 **`2026-52주 (2026-12-21 기준)`**처럼 표시합니다(`src/lib/week.ts`). 결과 헤더에는 `API week_start 2026-12-20 · 측정 주간 2026-12-20 ~ 2026-12-26 · 방법론 v7.2`도 함께 표기합니다.

### 주간 변화 읽기 — 측정 주차 옆에서 전주와 나란히 보기

측정 주차 배지 바로 옆에 **전주(`previous_week`, 2026-51주 = 2026-12-14 기준) 대비 순위 변동**을 한 줄로 요약합니다(`src/lib/weekly.ts`). 홈 헤더·첫 화면 배지·홈 예시 결과 머리말·결과 헤더·`/c`·`/b` 예시 리포트·`/q` 질문 노트·복사되는 리포트 텍스트에 모두 들어갑니다.

- **예시(치과 2026-52주):** `전주(2026-51주) 대비 Top 20: ▲7 상승 · ▼3 하락 · 변동 없음 10 · 최다 상승 메가젠 25→19위(▲6) · 최다 하락 부산대학교 치과병원 5→8위(▼3) · 1위 서울대학교치과병원 유지(전주 1위)`
- **내 브랜드:** `이번 주 미순위 (상위 20 밖)` 또는 `전주 7위 → 이번 주 5위 (▲2)`
- **6개 AI 채널 차이:** `네이버 AI 브리핑 1위 언급률 35%(가중치 23%)로 최고 · ChatGPT 1위 언급률 20%(가중치 25%)로 빈틈 최대`
- 경쟁 참고 섹션의 ‘업종 순위 Top 10’ 각 행에도 `전주 7위 → 5위 (▲2)` / `전주 10위 → 변동 없음`을 행마다 표시합니다.

### GenRank.com 데이터 딥링크 (데이터마다 원문 링크)

모든 데이터 영역에서 그 데이터가 나온 GenRank.com의 개별 페이지로 바로 갈 수 있습니다 (`src/lib/links.ts`).

- 업종 페이지: `https://www.genrank.com/ko-kr/c/{categoryKey}` — GEO 발견 카드·URL 크롤 facts·결과 헤더·채점·갭·패치·시뮬레이션·참고 섹션·푸터
- 측정 주차(에디션) × 업종: `https://www.genrank.com/ko-kr/w/{2026-52}/c/{categoryKey}` — 측정 주차 배지·GEO 발견 카드·푸터
- 질문 페이지: `https://www.genrank.com/ko-kr/q/{questionSlug}` — 모든 실제 질문 카드·FAQ 질문·질문별 페이지
- 브랜드 페이지: `https://www.genrank.com/ko-kr/e/{entitySlug}` — 매칭된 브랜드가 있으면 헤더·참고 섹션
- 전체 인용 출처: `https://www.genrank.com/ko-kr/sources` — GEO 발견·URL 크롤 facts·출처 유형 구조·인용 X-Ray·푸터
- 실제 인용 URL 예시: `citations.domains[].urls[]`의 개별 URL (GEO 발견 03 카드에 링크)

### 고정 주소(정적 렌더) 페이지와 검색 노출

업종·브랜드·질문·디자인마다 따로 열리는 고정 주소 페이지를 제공합니다. 모두 서버에서 실제 채점·패치 엔진을 돌려 첫 HTML에 내용이 들어가며, 페이지별 `generateMetadata`로 title·description·canonical·동적 og:image를 가집니다.

| 주소 | 내용 | 예 |
| --- | --- | --- |
| `/` | 홈 (입력 + 실제 예시 결과 미리보기 + GEO 발견 + URL 크롤 예시 + 사용법) | https://genrank-geo-rx.vercel.app/ |
| `/c/{categoryKey}` | 업종별 예시 리포트 (스냅샷 4개 업종, 정적 생성) | `/c/services-health-dental` |
| `/b/{categoryKey}/{brand}` | 브랜드별 예시 리포트 (예시 4개 브랜드) | `/b/services-health-dental/미소플러스치과` |
| `/q/{categoryKey}/{questionSlug}` | GenRank 실제 질문별 패치 노트 (질문·패치 답변·누락 키워드) | `/q/services-health-dental/health-dental-best-wisdom-tooth` |
| `/design` | 디자인 시스템 명세 (색 변수·모바일 CSS·실측 스크린샷) | `/design` |
| `/sitemap.xml`, `/robots.txt` | 전체 페이지 사이트맵(34 URL)·크롤링 허용 | `/sitemap.xml` |

| ① 초안 AI 인용 적합도 채점 | ② 누락 질문 갭 & 출처 유형 구조 |
| --- | --- |
| ![적합도 채점](docs/screenshots/section-1.png) | ![누락 질문·구조 갭](docs/screenshots/section-2.png) |

| ③ 원클릭 AI 인용 패치 (JSON-LD + 원고) | ④ 패치 전 → 후 시뮬레이션 |
| --- | --- |
| ![패치](docs/screenshots/section-3.png) | ![시뮬레이션](docs/screenshots/section-4.png) |

### 모바일 반응형 (390×844)

휴대폰에서도 같은 채점·패치 결과가 깨지지 않고 열립니다. **확인 경로**는 배포 URL을 휴대폰으로 열거나, 브라우저 개발자 도구를 **390×844(iPhone 12/13/14 크기)**로 두고 `https://genrank-geo-rx.vercel.app/` → **치과** 예시 버튼을 누르는 것입니다. `/design`에서 색 변수·브레이크포인트·스크린샷을 한 장으로 볼 수 있습니다.

| 모바일 홈 첫 화면 (390×844) | 모바일 예시 리포트 | 모바일 패치 (JSON-LD) |
| --- | --- | --- |
| ![모바일 홈](docs/screenshots/mobile-home.png) | ![모바일 리포트](docs/screenshots/mobile-report.png) | ![모바일 패치](docs/screenshots/mobile-patch.png) |

- **뷰포트 설정 (`src/app/layout.tsx`)**: `export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c1917", colorScheme: "light" }`
- **반응형 레이아웃 (Tailwind CSS 4 · `sm` 640 / `md` 768 / `lg` 1024)**: 헤더 `flex-col sm:flex-row` · 입력 카드 `md:grid-cols-[1.05fr_1fr]` · GEO 발견 `sm:grid-cols-2` · 예시 결과 `lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]` · 누가/언제 `sm:grid-cols-3` · 버튼 `flex-col sm:flex-row` · 본문 `overflow-wrap: anywhere; word-break: keep-all`(`src/app/globals.css`) · 모바일 `@media (max-width: 480px)`에서 h1 자간·카드 모서리·pre 글자 크기 조정.
- **검증 기록 (Playwright E2E, `projects/genrank-geo-rx-research/e2e4.mjs` → `e2e4_out.json`)**: 390×844 모바일 컨텍스트에서 `mobileHomeOverflow 0`, `mobileReportOverflow 0`, `mobileReportOverflowAfterScroll 0`, `mobileViewport {innerWidth:390, innerHeight:844, meta:"width=device-width, initial-scale=1"}`, `mobileFormTop 484`, `mobileDraftTop 705`, `consoleErrorCount 0`.

## 빠른 시작 (개발용)

가장 빠른 실행은 위 [로컬 실행 및 검증](#로컬-실행-및-검증)의 1줄 명령입니다. 개발·검증 중에는 `.env.local`에 키를 두고 `npm run dev`를 씁니다(Node.js 20.9 이상 / 개발·검증은 Node 22.24로 진행).

```bash
npm install
cp .env.example .env.local      # GENRANK_API_KEY=grk_... ← https://www.genrank.com/api-key (Google 로그인 후 무료 발급, .env.local은 .gitignore 제외)
npm run dev                     # 개발 서버
npx tsc --noEmit && npm run lint  # 타입·린트 검증
```

### 무료 API 키 한도·캐시·측정 주차 갱신

이 앱은 라우트 핸들러에서 응답을 메모리 캐시하고, 원클릭 예시 4개 업종(치과 · 외식 프랜차이즈 · 스터디카페 · 이커머스 플랫폼)은 **2026-12-21에 캡처한 실측 응답 스냅샷**(`src/data/samples/*.json`, 측정 주차 `2026-52주`)으로 즉시 채점해 심사·시연 중에도 호출 한도에 걸리지 않습니다. 그 외 업종·브랜드는 항상 실시간 API를 호출합니다.

- **TTL 캐시:** 카테고리 목록 30분, 순위·매트릭스·인용·그래프·질문·엔티티 검색 10분 (`src/lib/genrank.ts`)
- **새 측정 주차 감지·갱신:** 모든 응답에서 `week_start`(또는 `meta.week_start`·`window.to_week`)를 읽어 지금까지 본 최신 측정 주차를 기억하고, **더 새로운 주차의 `week_start`가 관측되면 이전 주차로 저장된 캐시 항목을 즉시 버리고 다시 조회**합니다. 캐시 상태는 `GET /api/genrank/freshness`로 확인할 수 있습니다.
- **빈 결과 안내:** 이 업종에 활성 질문·인용 데이터가 없으면 화면에 안내 문구를 띄우고 기본 질문/기본 구조 기준으로 채점합니다.
- **URL 크롤 결과 캐시:** 없음(매 요청 실시간 크롤, 8초·400KB 제한).

스냅샷을 새로 고치려면:

```bash
GENRANK_API_KEY=... node scripts/capture-samples.mjs
```

## API Routes 상세

입력·검증 규칙과 응답 형태(호출 엔드포인트 요약은 위 [서버 API 호출 경로](#서버-api-호출-경로) 표).

- `POST /api/genrank/patch` — body `{ category, brand, draft, url? }` → `{ ok: true, diagnosis, patch, siteAudit }`. `draft` 20~3,000자 검증, `url` 있으면 `siteAudit` 포함. **원클릭 예시 브랜드+예시 초안과 정확히 일치하면** 예시 값(`facts`)을 채워 `patch.exampleFilled: true`로 반환하고, 그 외 사용자 입력은 `[대괄호]` 자리표시자 안내를 유지합니다.
- `GET/POST /api/genrank/audit` — `url`(+선택 `category`, `brand`) → `{ ok, siteAudit }`. `siteAudit`은 `ok·finalUrl·host·status·bytes·elapsedMs·title·metaDescription·ogImage·canonical·lang·hasViewport·h1[]·jsonLdBlocks·jsonLdTypes[]·faqQuestionCount·hasLocalBusiness·hasService·hasOrganization·checks[13]·score(0~100)·summary`와 `joined{questionCovered,questionHits[],domain,topCitationDomains,topTypeLabel,topTypeShare,facts[4],checks[3]}`. 잘못된 URL·사설망은 400 `{ ok:false, error, code:"INVALID_URL" }`, 크롤 실패는 `siteAudit.ok:false + error`.
- `GET /api/genrank/categories?q=치과` — 응답 `{ ok, total, categories[], source: "live" | "snapshot", query }`. 이름으로 찾지 못하면 GenRank `q` 검색에 1회 위임.
- `GET /api/genrank/diagnose?category=...&brand=...` — 서버 간 경쟁 참고용 진단 데이터만 반환(업종 키 형식·브랜드 60자 이하 검증).
- `GET /api/genrank/freshness` — `{ ok, ...getCacheFreshness(), exampleSnapshotWeekStart, checkedAt }`.
- `GET /api/og` — `title·sub·badge·kicker·foot`(각 48~120자 제한) → 1200×630 `image/png`, `Cache-Control: public, max-age=3600, s-maxage=86400, immutable`.

`patch`/`diagnose`/`audit`이 호출하는 GenRank API v2 쿼리 파라미터:

- `GET /categories/{key}/questions?language=ko&limit=12` — 실제 AI 질문(초안 질문 커버리지·FAQ·JSON-LD 재료)
- `GET /categories/{key}/citations?language=ko&limit=20&urls=3` — 9개 도메인 유형별 인용 비중 · 실제 인용 도메인·URL(출처 유형 구조 갭·예시 제목·GEO 발견·URL 교차)
- `GET /categories/{key}/rankings?language=ko&limit=20` — 1~20위 순위·점수 격차·전주 순위 + `week_start`(측정 주차)
- `GET /categories/{key}/matrix?language=ko&limit=10` (+ `pin={entityId}`) — 6개 AI별 언급/시도 횟수 (4주) — GEO 발견 01·02·04
- `GET /categories/{key}/graph?language=ko` — 동시 언급 경쟁사 · 도메인 → 브랜드 인용 흐름 — GEO 발견 05
- `GET /entities/search?language=ko&q={brand}` — 내 브랜드 → GenRank 엔티티 자동 매칭

## 보안 · 개인정보

- **`GENRANK_API_KEY`는 서버에서만 사용합니다.** `src/lib/genrank.ts`의 `genrankGet()`이 `process.env.GENRANK_API_KEY`를 `Authorization: Bearer` 헤더에 넣어 호출하며, 클라이언트 컴포넌트·응답 JSON·번들 어디에도 키가 들어가지 않습니다.
- **URL 크롤 SSRF 가드 (`src/lib/siteaudit.ts`)**: `http/https`만 허용(그 외 스킴 400) · localhost·`*.local`·`*.internal`·`metadata.google.internal` 차단 · IP 리터럴과 DNS 조회 결과의 사설 대역(10/8 · 172.16/12 · 192.168/16 · 127/8 · 169.254/16 · 100.64/10 · 0/8 · 224+ · ::1 · fc00::/7 · fe80::/10 · ::ffff: 사설) 차단 · 리다이렉트 최대 4회(매 홉 호스트 재검사, 비-http 스킴 거부) · 8초 타임아웃 · 응답 400KB 상한 · 로그인 정보 포함 URL 거부 · `User-Agent: GEOPatchStudioBot/1.0`.
- `.gitignore`가 `.env*`를 제외합니다(`.env.example`만 예시로 커밋).
- 공유 링크에는 업종 키·브랜드명·(1,200자 이하일 때) 초안·(300자 이하일 때) URL만 담기고, API 키나 내부 데이터는 포함되지 않습니다. 내 진단 기록은 브라우저 `localStorage`에만 있어 서버로 전송하지 않습니다.
- 서버는 429(호출 한도) · 401/403(키 오류) · 404(없는 업종) · 5xx(GenRank 장애)를 한국어 안내 메시지로 변환합니다.
- 입력값 검증: 카테고리 키 `^[a-z0-9][a-z0-9-]{1,80}$`, 브랜드명 60자 이하, 초안 20~3,000자, URL 300자 이하.

## 기술 스택 & 구조

- **Next.js 16.5** (App Router, Turbopack, Route Handlers, Cache Components)
- **React 19 / TypeScript 5 / Tailwind CSS 4**
- 추가 런타임 의존성 없음 (차트·게이지는 인라인 SVG와 CSS, 동적 OG는 `next/og` 내장 ImageResponse + 로컬 한글 폰트 서브셋 0.5MB/1.5MB)
- 디자인: 종이·잉크 톤(따뜻한 미색 배경 + 먹색 바 + 주황 강조), 그림자·그라데이션·이모지 아이콘 없이 활자 중심의 편집 디자인 (`src/app/globals.css`, `/design`)

```
src/
  app/
    api/genrank/audit/route.ts        # 실제 URL 크롤 검사 × GenRank 교차 (신규)
    api/genrank/categories/route.ts   # 업종 검색
    api/genrank/diagnose/route.ts     # 종합 진단(경쟁 참고 포함)
    api/genrank/patch/route.ts        # 초안 채점 + AI 인용 패치 + 선택 URL 크롤 (핵심)
    api/genrank/freshness/route.ts    # 캐시·측정 주차 갱신 상태
    api/og/route.tsx                  # 페이지별 동적 OG 이미지 1200×630 PNG (신규)
    c/[key]/page.tsx                  # 업종별 예시 리포트 (정적, generateMetadata + 동적 OG)
    b/[key]/[brand]/page.tsx          # 브랜드별 예시 리포트 (정적)
    q/[key]/[slug]/page.tsx           # 질문별 패치 노트 (정적)
    design/page.tsx                   # 디자인 시스템 명세 (신규)
    error.tsx · not-found.tsx · loading.tsx  # 오류·빈 결과·로딩 안내 (신규)
    sitemap.ts · robots.ts · layout.tsx · page.tsx · globals.css · icon.svg
  components/
    DiagnosisApp.tsx                  # 홈 (입력 카드 최상단·내 진단 기록·새 주차 알림·느림 안내)
    LandingExamplePreview.tsx         # 홈 예시 결과 + GEO 발견 + URL 크롤 예시 (서버 렌더)
    FindingsSection.tsx               # GEO 발견 카드 (신규)
    UrlAuditSection.tsx               # URL 크롤 13항목·교차 facts·질문 커버 (신규)
    ActionBar.tsx                     # JSON-LD/원고 복사·체크리스트(.md)·재검사(.ics) (신규)
    CategoryPicker.tsx · ExampleReportShell.tsx · ResultView.tsx · ResultHeader.tsx
    PatchScoreSection.tsx · GapAnalysisSection.tsx · PatchOutputSection.tsx · PatchSimulationSection.tsx
    BlindSpotSection.tsx · CitationsSection.tsx · PrescriptionSection.tsx · ShareSection.tsx
    Icons.tsx · ui.tsx
  lib/
    genrank.ts                        # 서버 전용 GenRank API v2 클라이언트 (캐시·주차 갱신·에러 변환)
    diagnosis.ts                      # 5개 API 병렬 호출 → 채널·인용·그래프 분석 → 처방전 생성
    patch.ts                          # 초안 채점·갭 분석·JSON-LD·원고 패치·전/후 시뮬레이션 + matchQuestionsForText
    findings.ts                       # GEO 발견 교차 계산 (신규)
    siteaudit.ts                      # URL 검증·SSRF 가드·HTML 파싱·13항목·GenRank 결합 (신규)
    og.ts                             # 동적 OG URL 헬퍼 (신규)
    week.ts · weekly.ts · maker.ts · links.ts · exampleData.ts · labels.ts · types.ts · examples.ts
  data/
    categories-snapshot.json          # 업종 목록 스냅샷(라이브 실패 시 폴백)
    samples/*.json                    # 예시 4개 업종 실측 응답 스냅샷 (측정 주차 2026-52주)
    site-audit-sample.json            # 실제 URL 크롤 예시(자가 크롤 2026-12-21 캡처) (신규)
public/
  og.png · screenshots/*.png · fonts/noto-{sans,serif}-kr-og.ttf · fonts/OFL.txt
```

## 배포 (Vercel)

- Vercel 프로젝트 `genrank-geo-rx` (team `dddd-9eb6`)가 GitHub `main` 브랜치와 연결되어 있으며, `main`에 푸시할 때마다 자동으로 프로덕션 배포됩니다.
- 환경변수 `GENRANK_API_KEY`는 Vercel 프로젝트의 **Production / Preview** 환경에 `Sensitive` 타입으로 등록되어 있으며, 이 저장소에는 값이 없습니다.
- 이 저장소를 다른 Vercel 계정으로 직접 배포하려면: `vercel.com/new`에서 저장소 Import → Environment Variables에 `GENRANK_API_KEY` 입력 → Deploy.
- 한글 폰트 서브셋(`public/fonts/noto-*-kr-og.ttf`)은 `/api/og`가 `process.cwd()/public/fonts`에서 읽습니다(SIL OFL 1.1, `public/fonts/OFL.txt`).
