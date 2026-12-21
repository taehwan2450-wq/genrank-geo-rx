# GEO Patch Studio — 내 글·홈페이지 AI 인용 패치 스튜디오

> **GenRank 공모전 개발 트랙 출품작 · 참가번호 0197**
> 홈페이지·블로그 글을 **발행하기 직전**, 소상공인·웹제작자·마케터가 여는 AI 인용 패치 스튜디오입니다.
> 업종과 초안을 붙여넣으면 **GenRank.com 공개 API v2**의 실제 AI 질문(`/questions`)과 실제 인용 출처(`/citations`)에 대조해 **AI 인용 적합도**를 채점하고, 홈페이지 head용 **JSON-LD(`FAQPage` + `LocalBusiness`/`Service`)**, 네이버 블로그·티스토리용 **Before → After 구조화 원고 패치**, **패치 전/후 예상 AI 인용 커버리지 시뮬레이션**을 만들어 줍니다.
> 데이터 출처: **GenRank.com** (https://www.genrank.com) · 측정 주차 **2026-52주 (2026-12-21 기준, API week_start 2026-12-20)**

- **배포 URL:** https://genrank-geo-rx.vercel.app
- **GitHub:** https://github.com/taehwan2450-wq/genrank-geo-rx (Public)
- **시연 영상:** https://youtu.be/eWOXFRg4V-Y (새 GEO Patch Studio 시연 · 32초 · 측정 주차 2026-52주 기준)

## 최신 화면 스크린샷 — 종이·잉크 에디토리얼 디자인

따뜻한 미색 종이 바탕 · 먹색 헤더 바 · 주황 강조 한 점, 그림자·그라데이션·이모지 아이콘 없이 세리프 제목과 활자 중심으로 짠 **종이·잉크 에디토리얼 디자인**입니다.

| 데스크톱 화면 (1440×950) | 모바일 화면 (390×844) |
| --- | --- |
| ![데스크톱 화면](docs/screenshots/home.png) | ![모바일 화면](docs/screenshots/mobile-home.png) |

모바일 390×844에서도 같은 첫 화면(측정 주차·주간 변화 읽기·만든 사람의 문제의식·예시 결과)이 가로 스크롤 없이 보입니다. 자세한 반응형 근거와 스크린샷은 아래 [모바일 반응형 (390×844)](#모바일-반응형-390844)을 보세요.

## 서버 API 호출 경로

| 서버 라우트 | 호출하는 GenRank API v2 엔드포인트 | 역할 |
| --- | --- | --- |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` | **핵심 라우트.** 발행 직전 초안을 실제 AI 질문·인용 출처에 대조해 100점 채점 → 누락 질문·출처 구조 갭 → JSON-LD·Before→After 원고 패치 → 패치 전/후 시뮬레이션 반환 |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` (이름 검색 0건이면 `GET /categories?q=`) | 업종 목록 서버 캐시 + 업종명·키·영문명 검색 |
| `GET /api/genrank/diagnose?category=...&brand=...` | `GET /categories/{key}/rankings` · `/matrix` · `/citations` · `/graph` · `/questions` · `GET /entities/search` | 6개 AI 사각지대 진단·인용 출처 X-Ray·처방전 데이터만 JSON으로 반환 |
| `GET /api/genrank/freshness` | 직접 호출 없음 (서버 캐시 상태·관측된 최신 `week_start`·예시 스냅샷 주차 반환) | 새 측정 주차 감지 시 이전 주차 캐시 폐기·재조회 상태 확인 |

## 로컬 실행 및 검증

```bash
GENRANK_API_KEY=grk_... npm install && npm run build && npm run start   # http://localhost:3000 (Node.js 20.9+)
curl -s http://localhost:3000/api/genrank/freshness                     # 캐시·측정 주차 상태 200 확인
curl -s "http://localhost:3000/api/genrank/categories?q=치과"            # 업종 검색 200 확인
curl -s -X POST http://localhost:3000/api/genrank/patch -H 'Content-Type: application/json' -d '{"category":"services-health-dental","brand":"미소플러스치과","draft":"20자 이상 초안"}'   # 초안 채점·패치 200 확인
```

## 누가, 언제, 왜 여나요?

- **누가:** 가게 소개글·FAQ·블로그를 직접 쓰는 **소상공인**, 고객 홈페이지에 구조화 데이터를 넣는 **웹제작자**, 콘텐츠를 발행하는 **마케터**
- **언제:** 홈페이지·블로그 글을 **발행하기 직전 3분** — “이 초안이 ChatGPT·네이버 AI·Claude에 인용될까?”가 궁금한 순간
- **기존 vs 지금:** 기존에는 순위표만 보고 어떤 질문이 빠졌는지 모른 채 감으로 글을 썼습니다. 지금은 초안을 붙여넣으면 실제 AI 질문 5~12개와 인용 출처 유형 비중에 대조해 **빠진 질문과 부족한 구조를 채운 JSON-LD·원고 패치**를 바로 받아 그날 발행할 수 있습니다. (예시 초안 기준 28점 D → 예시 값을 채운 패치 후 100점 A)

### 이 스튜디오의 원칙

1. **AI 답변은 ‘질문에 답하는 글’을 인용합니다** — 그래서 순위표를 다시 그리지 않고, 내 초안이 실제 AI 질문에 답하고 있는지부터 봅니다.
2. **가장 싸게 고칠 수 있는 순간은 발행 직전 3분입니다** — 발행 후 몇 주를 기다리지 않고, 올리기 전에 빠진 질문과 구조를 바로 채웁니다.
3. **실제로 발행되는 것은 ‘복붙할 수 있는 패치’뿐입니다** — 입력한 그대로 홈페이지 head용 JSON-LD와 네이버 블로그·티스토리용 원고 패치를 복사하게 해 줍니다.

### 만든 사람의 관점 — 부산 소상공인 웹 스튜디오 TP스튜디오에서

이 도구는 부산에서 소상공인·1인 브랜드 홈페이지를 만드는 **1인 웹 스튜디오 TP스튜디오**가 현장에서 겪은 문제의식에서 시작했습니다(`src/lib/maker.ts`, 첫 화면 ‘만든 사람의 문제의식 · Maker’s note’ 섹션).

- **현장에서 본 것:** 한식당 ‘온담’·카페 ‘여백’·기업 ‘FORMWORK’ 데모 홈페이지를 직접 만들고 가게 홍보글(「가게·브랜드 첫 홈페이지, 15만 원대로 제대로 만드는 기준 3가지」)을 쓰면서, 사장님들이 가장 먼저 묻는 건 예쁜 애니메이션이 아니라 **“손님이 ChatGPT·네이버 AI에서 우리 가게를 찾나”**였습니다. 모바일에서 메뉴·위치·영업시간·문의가 한눈에 보이게 만들어도, 정작 손님은 AI가 인용한 몇 개 글만 읽습니다.
- **웹제작자가 느낀 빈틈:** 같은 가게 정보를 홈페이지·플레이스·블로그에 조금씩 다르게 적으면 AI는 무엇을 사실로 읽을지 못 고릅니다. 발행 전에 “AI가 실제로 묻는 질문(예: ‘어린이 치과 잘 보기로 유명한 곳’)에 답이 빠졌는지” 확인할 체크리스트가 없었습니다.
- **그래서 만든 것:** TP스튜디오가 고객 홈페이지를 만들 때 쓰던 점검표를 **발행 직전 3분 도구**로 옮겼습니다. 순위표를 또 그리는 대신 초안을 실제 GenRank 질문·인용 출처 유형에 대조해 빠진 질문과 구조를 짚고, JSON-LD·구조화 원고 패치로 바로 내줍니다.

## 이 앱이 하는 일

업종과 내 가게·서비스명, **발행 직전 초안**(홈페이지 소개글·FAQ·네이버 블로그 초안 모두 가능)을 입력하면 아래 4단계 패치 리포트를 돌려줍니다. **홈 첫 화면(서버 렌더 HTML)에는 치과 예시의 실제 채점 결과(28점 → 100점)와 누락 질문·JSON-LD·원고 패치 미리보기가 바로 보입니다.** 예시 4개 업종은 원클릭 예시 초안 채우기 + 채점 버튼으로 바로 체험할 수 있습니다.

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

**경쟁 환경 참고 근거(접이식 섹션)** — 결과 아래 `<details>`로 접힌 참고 섹션에 기존의 **6개 AI 사각지대 진단**, **실제 AI 인용 출처 X-Ray**, **1위 탈환 처방전 & 복붙 템플릿**을 함께 두었습니다. 첫 화면의 주인공은 ‘내 초안 채점 + JSON-LD/원고 패치’입니다.

### GenRank 측정 주차 표기

화면 상단 헤더·첫 화면 배지·진단 결과 헤더·각 데이터 링크·리포트 푸터에 **GenRank 측정 주차**를 명시합니다. GenRank 한국어 인덱스의 `week_start`(일요일 시작)를 ISO 주차와 기준일(그 주의 월요일)로 변환해, 예시 스냅샷·실시간 API 모두 **`2026-52주 (2026-12-21 기준)`**처럼 표시합니다 (`src/lib/week.ts`). 결과 헤더에는 `API week_start 2026-12-20 · 측정 주간 2026-12-20 ~ 2026-12-26 · 방법론 v7.2`도 함께 표기합니다.

### 주간 변화 읽기 — 측정 주차 옆에서 전주와 나란히 보기

측정 주차 배지 바로 옆에 **전주(`previous_week`, 2026-51주 = 2026-12-14 기준) 대비 순위 변동**을 한 줄로 요약합니다(`src/lib/weekly.ts`). 홈 헤더·첫 화면 배지·홈 예시 결과 머리말·결과 헤더·`/c`·`/b` 예시 리포트·`/q` 질문 노트·복사되는 리포트 텍스트에 모두 들어갑니다.

- **예시(치과 2026-52주):** `전주(2026-51주) 대비 Top 20: ▲7 상승 · ▼3 하락 · 변동 없음 10 · 최다 상승 메가젠 25→19위(▲6) · 최다 하락 부산대학교 치과병원 5→8위(▼3) · 1위 서울대학교치과병원 유지(전주 1위)`
- **내 브랜드:** `이번 주 미순위 (상위 20 밖)` 또는 `전주 7위 → 이번 주 5위 (▲2)`
- **6개 AI 채널 차이:** `네이버 AI 브리핑 1위 언급률 35%(가중치 23%)로 최고 · ChatGPT 1위 언급률 20%(가중치 25%)로 빈틈 최대`
- 경쟁 참고 섹션의 ‘업종 순위 Top 10’ 각 행에도 `전주 7위 → 5위 (▲2)` / `전주 10위 → 변동 없음`을 행마다 표시합니다.

### GenRank.com 데이터 딥링크 (데이터마다 원문 링크)

모든 데이터 영역에서 그 데이터가 나온 GenRank.com의 개별 페이지로 바로 갈 수 있습니다 (`src/lib/links.ts`).

- 업종 페이지: `https://www.genrank.com/ko-kr/c/{categoryKey}` — 결과 헤더·채점·갭·패치·시뮬레이션·참고 섹션·푸터
- 측정 주차(에디션) × 업종: `https://www.genrank.com/ko-kr/w/{2026-52}/c/{categoryKey}` — 측정 주차 배지·푸터
- 질문 페이지: `https://www.genrank.com/ko-kr/q/{questionSlug}` — 모든 실제 질문 카드·FAQ 질문·질문별 페이지
- 브랜드 페이지: `https://www.genrank.com/ko-kr/e/{entitySlug}` — 매칭된 브랜드가 있으면 헤더·참고 섹션
- 전체 인용 출처: `https://www.genrank.com/ko-kr/sources` — 출처 유형 구조·인용 X-Ray·푸터

### 고정 주소(정적 렌더) 페이지와 검색 노출

업종·브랜드·질문마다 따로 열리는 고정 주소 페이지를 제공합니다. 모두 서버에서 실제 채점·패치 엔진을 돌려 첫 HTML에 내용이 들어가며, 페이지별 title·description·canonical·OG를 가집니다.

| 주소 | 내용 | 예 |
| --- | --- | --- |
| `/` | 홈 (입력 + 실제 예시 결과 미리보기 + 사용법) | https://genrank-geo-rx.vercel.app/ |
| `/c/{categoryKey}` | 업종별 예시 리포트 (스냅샷 4개 업종, 정적 생성) | `/c/services-health-dental` |
| `/b/{categoryKey}/{brand}` | 브랜드별 예시 리포트 (예시 4개 브랜드) | `/b/services-health-dental/미소플러스치과` |
| `/q/{categoryKey}/{questionSlug}` | GenRank 실제 질문별 패치 노트 (질문·패치 답변·누락 키워드) | `/q/services-health-dental/health-dental-best-wisdom-tooth` |
| `/sitemap.xml`, `/robots.txt` | 전체 페이지 사이트맵·크롤링 허용 | `/sitemap.xml` |

| ① 초안 AI 인용 적합도 채점 | ② 누락 질문 갭 & 출처 유형 구조 |
| --- | --- |
| ![적합도 채점](docs/screenshots/section-1.png) | ![누락 질문·구조 갭](docs/screenshots/section-2.png) |

| ③ 원클릭 AI 인용 패치 (JSON-LD + 원고) | ④ 패치 전 → 후 시뮬레이션 |
| --- | --- |
| ![패치](docs/screenshots/section-3.png) | ![시뮬레이션](docs/screenshots/section-4.png) |

### 모바일 반응형 (390×844)

휴대폰에서도 같은 채점·패치 결과가 깨지지 않고 열립니다. **확인 경로**는 배포 URL을 휴대폰으로 열거나, 브라우저 개발자 도구를 **390×844(iPhone 12/13/14 크기)**로 두고 `https://genrank-geo-rx.vercel.app/` → **치과** 예시 버튼을 누르는 것입니다.

| 모바일 홈 첫 화면 (390×844) | 모바일 예시 리포트 | 모바일 패치 (JSON-LD) |
| --- | --- | --- |
| ![모바일 홈](docs/screenshots/mobile-home.png) | ![모바일 리포트](docs/screenshots/mobile-report.png) | ![모바일 패치](docs/screenshots/mobile-patch.png) |

- **뷰포트 설정 (`src/app/layout.tsx`)**: `export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1c1917", colorScheme: "light" }` — 모바일 상태바 색을 새 종이·잉크 디자인의 먹색(`#1c1917`)으로 맞추고, 확대 없이 화면 폭에 맞춰 렌더합니다. HTML에는 `<meta name="viewport" content="width=device-width, initial-scale=1">`와 `<meta name="theme-color" content="#1c1917">`가 출력됩니다.
- **반응형 레이아웃 (Tailwind CSS 4 · `sm` 640 / `md` 768 / `lg` 1024)**:
  - 상단 헤더: `flex-col sm:flex-row` — 모바일에서는 로고·측정 주차 칩이 위아래로 쌓이고, 데스크톱에서는 한 줄
  - 첫 화면 히어로: `grid ... lg:grid-cols-[1.25fr_0.75fr]` — 모바일 1단, 데스크톱 2단(제목 + 이 스튜디오의 원칙)
  - 누가·언제·기존 대비 / 만든 사람의 문제의식: `sm:grid-cols-3` — 모바일 1단, 640px 이상 3단
  - 홈 예시 결과: `lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]`, 패치 JSON-LD: `lg:grid-cols-[1fr_300px]` — 모바일 1단
  - 입력 카드: `md:grid-cols-[1.05fr_1fr]`, 버튼 영역: `flex-col sm:flex-row`
  - 본문: `overflow-wrap: anywhere; word-break: keep-all`(`src/app/globals.css`)로 긴 URL·JSON이 모바일 가로 스크롤을 만들지 않음
- **검증 기록 (Playwright E2E, `projects/genrank-geo-rx-research/e2e3.mjs`)**: 390×844 모바일 컨텍스트에서 `document.documentElement.scrollWidth - window.innerWidth = 0`(홈·예시 리포트 모두 가로 오버플로 0), `innerWidth 390 / innerHeight 844`, 뷰포트 메타 `width=device-width, initial-scale=1`, 콘솔 에러 0. 홈·예시 결과·패치 섹션 스크린샷도 같은 실행에서 저장합니다(`docs/screenshots/mobile-home.png` 등).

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

스냅샷을 새로 고치려면:

```bash
GENRANK_API_KEY=... node scripts/capture-samples.mjs
```

## API Routes 상세

입력·검증 규칙과 응답 형태(호출 엔드포인트 요약은 위 [서버 API 호출 경로](#서버-api-호출-경로) 표).

- `POST /api/genrank/patch` — body `{ category, brand, draft }` → `{ ok: true, diagnosis, patch }`. `draft` 20~3,000자 검증. **원클릭 예시 브랜드+예시 초안과 정확히 일치하면** 예시 값(`facts`)을 채워 `patch.exampleFilled: true`로 반환하고, 그 외 사용자 입력은 `[대괄호]` 자리표시자 안내를 유지합니다.
- `GET /api/genrank/categories?q=치과` — 응답 `{ ok, total, categories[], source: "live" | "snapshot", query }`. 이름으로 찾지 못하면 GenRank `q` 검색에 1회 위임.
- `GET /api/genrank/diagnose?category=...&brand=...` — 서버 간 경쟁 참고용 진단 데이터만 반환(업종 키 형식·브랜드 60자 이하 검증).
- `GET /api/genrank/freshness` — `{ ok, ...getCacheFreshness(), exampleSnapshotWeekStart, checkedAt }`.

`patch`/`diagnose`가 호출하는 GenRank API v2 쿼리 파라미터:

- `GET /categories/{key}/questions?language=ko&limit=12` — 실제 AI 질문(초안 질문 커버리지·FAQ·JSON-LD 재료)
- `GET /categories/{key}/citations?language=ko&limit=20&urls=3` — 9개 도메인 유형별 인용 비중 · 실제 인용 도메인·URL(출처 유형 구조 갭·예시 제목)
- `GET /categories/{key}/rankings?language=ko&limit=20` — 1~20위 순위·점수 격차·전주 순위 + `week_start`(측정 주차)
- `GET /categories/{key}/matrix?language=ko&limit=10` (+ `pin={entityId}`) — 6개 AI별 언급/시도 횟수 (4주)
- `GET /categories/{key}/graph?language=ko` — 동시 언급 경쟁사 · 도메인 → 브랜드 인용 흐름
- `GET /entities/search?language=ko&q={brand}` — 내 브랜드 → GenRank 엔티티 자동 매칭

## 보안 · 개인정보

- **`GENRANK_API_KEY`는 서버에서만 사용합니다.** `src/lib/genrank.ts`의 `genrankGet()`이 `process.env.GENRANK_API_KEY`를 `Authorization: Bearer` 헤더에 넣어 호출하며, 클라이언트 컴포넌트·응답 JSON·번들 어디에도 키가 들어가지 않습니다.
- `.gitignore`가 `.env*`를 제외합니다(`.env.example`만 예시로 커밋).
- 공유 링크에는 업종 키·브랜드명과(1,200자 이하일 때) 초안만 담기고, API 키나 내부 데이터는 포함되지 않습니다.
- 서버는 429(호출 한도) · 401/403(키 오류) · 404(없는 업종) · 5xx(GenRank 장애)를 한국어 안내 메시지로 변환합니다.
- 입력값 검증: 카테고리 키 `^[a-z0-9][a-z0-9-]{1,80}$`, 브랜드명 60자 이하, 초안 20~3,000자.

## 기술 스택 & 구조

- **Next.js 16.5** (App Router, Turbopack, Route Handlers, Cache Components)
- **React 19 / TypeScript 5 / Tailwind CSS 4**
- 추가 런타임 의존성 없음 (차트·게이지는 인라인 SVG와 CSS로 구현)
- 디자인: 종이·잉크 톤(따뜻한 미색 배경 + 먹색 바 + 주황 강조), 그림자·보라/파랑 그라데이션·이모지 아이콘 없이 활자 중심의 편집 디자인 (`src/app/globals.css`)

```
src/
  app/
    api/genrank/categories/route.ts   # 업종 검색
    api/genrank/diagnose/route.ts     # 종합 진단(경쟁 참고 포함)
    api/genrank/patch/route.ts        # 초안 채점 + AI 인용 패치 (핵심)
    api/genrank/freshness/route.ts    # 캐시·측정 주차 갱신 상태
    c/[key]/page.tsx                  # 업종별 예시 리포트 (정적)
    b/[key]/[brand]/page.tsx          # 브랜드별 예시 리포트 (정적)
    q/[key]/[slug]/page.tsx           # 질문별 패치 노트 (정적)
    sitemap.ts · robots.ts
    layout.tsx · page.tsx · globals.css · icon.svg
  components/
    DiagnosisApp.tsx                  # 홈(원칙·누가/언제/기존 대비, 업종/브랜드/초안 입력, 예시 초안 원클릭)
    LandingExamplePreview.tsx         # 홈 첫 화면에 보이는 실제 예시 채점·패치 결과 (서버 렌더)
    CategoryPicker.tsx                # 업종 검색 콤보박스 (레이스 컨디션 가드 포함)
    ExampleReportShell.tsx            # /c·/b 정적 리포트 껍데기
    ResultView.tsx                    # 결과 컨테이너(패치 4단계 + 접이식 경쟁 참고)
    ResultHeader.tsx                  # 브랜드·측정 주차·전/후 점수·GenRank 딥링크 헤더
    PatchScoreSection.tsx             # 01 초안 AI 인용 적합도 채점 + 구조 신호 체크리스트
    GapAnalysisSection.tsx            # 02 누락 질문 갭 + 선호 출처 유형 구조 갭 (질문별 GenRank 링크)
    PatchOutputSection.tsx            # 03 JSON-LD + Before→After 구조화 원고 패치
    PatchSimulationSection.tsx        # 04 패치 전/후 예상 커버리지 시뮬레이션
    BlindSpotSection.tsx              # 참고 A: 6개 AI 사각지대 + 언급 매트릭스
    CitationsSection.tsx              # 참고 B: 인용 유형·도메인·URL·그래프
    PrescriptionSection.tsx           # 참고 C: 1위 탈환 처방전 액션 + 복붙 템플릿
    ShareSection.tsx                  # 05 패치 리포트 복사 / 링크·PDF 공유
  lib/
    genrank.ts                        # 서버 전용 GenRank API v2 클라이언트 (캐시·주차 갱신·에러 변환)
    diagnosis.ts                      # 5개 API 병렬 호출 → 채널·인용·그래프 분석 → 처방전 생성
    patch.ts                          # 초안 채점·갭 분석·JSON-LD·원고 패치·전/후 시뮬레이션 엔진
    week.ts                           # GenRank 측정 주차(week_start → ISO 주차·기준일) 표기
    weekly.ts                         # 전주(previous_week) 대비 순위 변동·내 브랜드·6개 AI 채널 차이 요약
    maker.ts                          # 만든 사람의 관점(부산 TP스튜디오 문제의식) 문장 데이터
    links.ts                          # GenRank 업종·질문·브랜드·측정 주차·출처 딥링크
    exampleData.ts                    # 예시 스냅샷으로 정적 리포트·질문 목록 계산
    labels.ts · types.ts · examples.ts # examples.ts: 예시 프리셋 + 예시 값(facts) + [대괄호] 채움 규칙
  data/
    categories-snapshot.json          # 업종 목록 스냅샷(라이브 실패 시 폴백)
    samples/*.json                    # 예시 4개 업종 실측 응답 스냅샷 (측정 주차 2026-52주)
```

## 배포 (Vercel)

- Vercel 프로젝트 `genrank-geo-rx` (team `dddd-9eb6`)가 GitHub `main` 브랜치와 연결되어 있으며, `main`에 푸시할 때마다 자동으로 프로덕션 배포됩니다.
- 환경변수 `GENRANK_API_KEY`는 Vercel 프로젝트의 **Production / Preview** 환경에 `Sensitive` 타입으로 등록되어 있으며, 이 저장소에는 값이 없습니다.
- 이 저장소를 다른 Vercel 계정으로 직접 배포하려면: `vercel.com/new`에서 저장소 Import → Environment Variables에 `GENRANK_API_KEY` 입력 → Deploy.
