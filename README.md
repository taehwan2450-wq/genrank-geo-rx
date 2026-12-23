# 기사님이 그냥 돌아갔습니다 — AI 추천 가전, 현관·복도·방문 통과 판정

**AI가 추천한 냉장고·세탁건조기·TV가 우리 집 현관문, 복도, 방문을 통과하는지** 폭 세 개만 넣으면 파란 평면도 위에서 확인하는 도구입니다. 배송 상자가 움직이다가 막히는 곳에 멈추고 **몇 cm 모자란지** 알려 주며, 주문 전에 판매처에 보낼 메모까지 복사해 줍니다. (GenRank 2027 · 참가번호 0197 · 개발 트랙)

- **누가·언제**: AI가 추천한 가전을 결제하기 전날 밤, "이거 우리 집 현관 들어가나?"가 걱정되는 사람.
- **숫자는 전부 실측·가정 구분**: 답변 집계는 GenRank.com AI 답변 원문 3,496편(2026-11-29~12-20, 185개 질문)에서 직접 센 값이고, `포장과 손 여유 6cm`·`문짝 제거 시 +4cm`는 화면에 표시된 **가정값**입니다. "통과 보장" 같은 표현은 쓰지 않습니다.
- **제품 크기**는 제조사 공식 스펙 페이지에서 확인된 가로×깊이(×높이)만 씁니다. 확인되지 않은 제품은 넣지 않았습니다.

## 페이지 구성

| 주소 | 내용 |
|---|---|
| `/` | 첫 화면 계산기. 제품 9종(기본 4개 + ‘더 보기’) + 직접 입력, 평면도 애니메이션·판정·1클릭 해결·메모 복사·하단 데이터 섹션 |
| `/p/[slug]` | 제품별 페이지 (9개). 해당 제품이 미리 선택된 통과 판정 + AI 답변 수 + GenRank 원문 링크 + 공식 스펙 출처 + 측정 주 |
| `/category/[key]` | 카테고리별 페이지 (`products-home-appliances-major` 대형 가전 / `products-electronics-tvs` TV) |
| `/q/[slug]` | 대표 질문 페이지 (12개). 질문 원문·AI 답변 수·통과 폭·반입 표현이 나온 답변 인용·자주 나온 제품·미리 선택된 계산기 |
| `/audit` | AI 답변 원문 3,496편 실측 분석표 (v14) + 치수 출처 표 + 원문 직접 판독 표 (9개 제품) |

모든 페이지는 서로 다른 `title`·`description`·`og:image`를 가집니다. `og:image`는 `/api/og?kicker=&title=&sub=&meta=`가 1200×630 PNG로 그립니다.
`sitemap.xml`에 `/`, `/audit`, 카테고리 2개, 제품 9개, 대표 질문 12개가 모두 들어갑니다.

### 옛 주소 리다이렉트 (`next.config.ts`) — 모두 308, 실제로 남아 있는 페이지만 연결

| 옛 주소 | 새 주소 | 상태 |
|---|---|---|
| `/item/{옛 category}/{slug}` — 남아 있는 제품 9종 slug | `/p/{slug}` | 308 |
| `/palette/{key}` — 남아 있는 카테고리 2종 (`products-home-appliances-major`, `products-electronics-tvs`) | `/category/{key}` | 308 |
| 그 밖의 `/item/...` (예: `퀵슬립-q4`, 단종 W2421WAMR), `/palette/{나머지 6개 옛 카테고리}` | `/` | 308 |
| `/item`, `/palette`, `/room`, `/room/:path*` | `/` | 308 |
| `/bubble/*`, `/b/*`, `/c/:key`, `/play/*`, `/design` | `/` | 308 |

`/q/:path*` → `/` 리다이렉트는 새 대표 질문 페이지 `/q/[slug]` 와 충돌하므로 두지 않습니다.

## 첫 화면 구성 (`/`)

1. **제목·부제** — `기사님이 그냥 돌아갔습니다` / `AI가 추천한 가전, 우리 집 문은 통과할까요?`
2. **평면도(SVG)** — 현관문 → 복도 → 방문을 제품 상자가 지나가는 애니메이션. 막히면 그 자리에 멈춰 `N cm 걸려요/모자라요` 표시.
3. **판정 박스(`#verdict`)** — 예: `방문에서 1cm 걸려요 · 포장까지 76cm인데 방문은 75cm예요.` + 1클릭 해결 버튼(`방문 문짝을 떼면 통과`, `포장을 풀고 옮기면 통과`, `다시 옮겨 보기` 등).
   - **판정 박스 바로 아래 한 줄**: `이 제품이 나온 AI 답변 25편 중 이 제품 자체 크기를 말한 답변 1편 · GenRank 원문 보기 ↗ · 측정 주 2026-52주 (저장본)` (제품을 고르면 `https://www.genrank.com/ko-kr/e/{slug}` 링크. 직접 입력 모드에서는 숨깁니다.)
4. **무엇을 들이나요?** — GenRank 순위에서 온 제품 9종 + 직접 입력. **제품 버튼은 4개만 기본 표시**하고 `더 보기 (5개 제품)` 버튼으로 나머지를 펼칩니다. 반복되는 측정 주 문구(`2026-52주 (2026-12-21 기준)`)는 목록 위에 **한 번만** 표시합니다. 각 버튼에는 `세탁건조기, 대형 가전 11위`처럼 카테고리 순위를 표시합니다.
5. **세 군데만 재세요** — 현관문 / 복도 / 방문 폭과 포장·손 여유(6cm는 가정). 원룸 체크박스.
6. **주문 전에 보낼 메모** — 제품·측정값·모자란 cm를 번호 목록으로 만들고 `메모 복사`.
7. **하단 데이터 섹션** — 큰 숫자 **`3,496편 중 17편`**(통과 폭·반입 표현이 나온 답변 수), 제품별 바 차트(원문 직접 판독 값), GenRank 항목 원문 링크.
8. **푸터** — `출처: GenRank.com`, 제품별 측정 주 안내, 가정값 고지, 제품·카테고리·대표 질문 링크, **`/audit` 분석표 링크**.

마지막 상태는 `localStorage('door1')`에 저장되어 다시 열면 복원됩니다 (제품·카테고리·질문 페이지에서 미리 선택된 제품은 그 제품으로 고정).

## 통과 계산 (`src/lib/door-calc.ts`)

- **입력**: 제품 가로 w · 깊이 d(제조사 공식 규격, cm), 현관문 문 폭, 복도 폭, 방문 폭, 포장 여유 `pad`(기본 6cm).
- **계산**: 제품을 세운 채 `W=w+pad, D=d+pad`, 짧은 변 `T`, 긴 변 `L`.
  - 원룸: 직선으로 통과하는지만 봄.
  - 방이 있으면 ① 그대로 미끄러지기 ② 돌려서 미끄러지기 ③ 복도→방문 직각 코너에서 돌리기(`turn(a, b, L, T)`: 각도 0~90°를 0.5°씩 보며 막히는 첫 각도를 찾고, `need()`로 복도/방문을 몇 cm 넓혀야 통과하는지 계산).
- **가정값(화면 표시 유지)**: 포장과 손 여유 **6cm**, 문짝을 떼면 폭 **+4cm**.
- **보지 않는 것**: 문 높이, 엘리베이터, 계단, 손잡이 → 화면 푸터에 `구매 전에 판매처에 확인하세요`라고 고지.
- 막혔을 때 대체 모델 제안은 같은 종류(세탁건조기↔세탁건조기, 냉장고↔냉장고, TV↔TV) 안에서만 합니다.

## 데이터 실측 — AI 답변 원문 3,496편 (2026-11-29 ~ 2026-12-20, 185개 질문)

원본: GenRank API v2 `GET /api/v2/questions/{slug}/results?language=ko&week={week}` 응답을 정규화한 `answers.jsonl`(정상 3,496편).
집계 스크립트: `scripts/build-door-data.py` → `src/data/door-check-data.json`, `src/data/door-questions.json`.

### 「통로 폭을 말한 답변 17편」 재검증 (2026-12-23)

| 표현 | 답변 수 |
|---|---:|
| 통로 폭 (통로폭 포함) | 2 |
| 복도 폭 | 2 |
| 현관 폭 | 1 |
| 문 폭 (`주문 폭주` 제외) | 4 |
| 문 너비 | 2 |
| 문틀 | 2 |
| 반입 (`초반입니다`·`후반입니다` 제외) | 4 |
| **합집합(중복 제거) = 첫 화면 큰 숫자** | **17편** |
| 핵심 6종(통로 폭·통로폭·복도 폭·현관 폭·문 폭·반입)만 합치면 | 13편 |
| `통로 폭`만 정확히 찾으면 | 2편 |
| v14 정의(`통로·동선·보행` + `폭·너비·공간·확보`) | 4편 (= 통로 폭 2 + 동선 확보 2) |
| 문 열림·도어 반경 (v14 정의) | 110편 |

### 제품별 「제품 자체 크기를 말한 답변」 — 원문 직접 판독 (2026-12-23)

v14의 정규식 근접 창(±200자)은 다른 제품 크기·TV 화면 크기(mm)·일반 설치 예시까지 오탐했습니다. 답변 원문을 직접 읽어 **그 제품 자체의 가로·깊이·높이를 말한 답변만** 다시 셌습니다. 판독 근거는 `docs/direct-read-audit.md`에 있습니다.

| 제품 | 공식 W×D×H (cm) | AI 답변 등장 | 제품 자체 크기 언급 | 비고 |
|---|---:|---:|---:|---|
| LG 트롬 워시콤보 | 70×83×99 | 25편 | **1편** | 정규식 6편 중 5편 제외(삼성 LCD 177.8mm·177mm, 60cm 설치 공간, 일반 깊이 875mm, 2026-11-29 GPT-6 Luna는 FC2521 치수라 FC2521에만 남김) |
| LG B182W13 | 55.5×58.5×140 | 8편 | **4편** | 4편 모두 B182W13 자체 치수 (`home-appliances-major-best-refrigerator`) |
| 삼성 S95H 65형 | 150.9×25.7×93.4 | 13편 | 0편 | — |
| 삼성 RT20FARL3S9 | 55.5×63.7×144.5 | 10편 | 4편 | — |
| LG B124W14 | 47.5×48.7×117 | 4편 | 2편 | — |
| LG B243W32 | 55.5×63.7×157.3 | 4편 | 1편 | — |
| LG B245W22 | 55.5×63.7×157.3 | 3편 | 1편 | 가로 555mm만 언급 |
| LG 트롬 워시콤보 FC2521 (25/21) | 70×88.5×99 | 10편 | 2편 | 11-29 700×990×885mm, 12-20 700×990×830mm(KX6C 표기) |
| 삼성 비스포크 AI 콤보 WD90H25BHW | 68.6×87.5×111 | 3편 | 1편 | — |

2026-12-23 **LG 오브제컬렉션 워시타워 W2421WAMR**(70×83×189, 등장 3편·자체 크기 언급 0편)은 LG전자 공식 페이지(https://www.lge.co.kr/product/all-in-one-laundry/w2421wamr)에 “단종 제품입니다.”로 표시되어 제품 목록·데이터·리다이렉트·sitemap에서 뺐습니다(제품 9종).

공식 치수 출처 (2026-12-23 직접 확인):

- LG B124W14 — https://www.lge.co.kr/product/refrigerators/b124w14 (475×1,170×487mm)
- LG B243W32 — https://www.lge.co.kr/product/refrigerators/b243w32 (555×1,573×637mm)
- LG B245W22 — https://www.lge.co.kr/product/refrigerators/b245w22 (555×1,573×637mm)
- LG FC2521TX6C — https://www.lge.co.kr/product/wash-combo/fc2521tx6c (700×990×885mm)
- 단종 제외: LG W2421WAMR — https://www.lge.co.kr/product/all-in-one-laundry/w2421wamr (700×1,890×830mm, 페이지에 “단종 제품입니다.”)
- 삼성 RT20FARL3S9 — https://www.samsung.com/sec/support/model/RT20FARL3S9/ (555×1,445×637mm)
- 삼성 WD90H25BHW — https://www.samsung.com/sec/support/model/WD90H25BHW/ (686×1,110×875mm)
- 기존 3종(LG FH25KA 워시콤보 · LG B182W13 · 삼성 S95H 65형)은 제조사 공식 스펙 기준 대표값(각 700×830×990mm · 555×585×1,400mm · 1,509.5×256.8×933.7mm)

## 주 1회 순위 갱신 구조 — 제품별(per-item) 처리

| GenRank API v2 경로 | 쓰임 |
|---|---|
| `GET /categories/products-home-appliances-major/rankings?language=ko&limit=50` | 대형 가전 순위 |
| `GET /categories/products-electronics-tvs/rankings?language=ko&limit=50` | TV 순위 |
| `GET /api/v2/questions/{slug}/results?language=ko&week={week}` | 답변 원문 3,496편 집계(빌드 스크립트 입력) |

1. **제품별 처리 (`src/lib/door-rankings.ts`)** — 카테고리별 응답을 각각 받아 제품별로 합칩니다.
   - 응답에 그 제품(GenRank 엔티티 slug)이 있으면 그 응답의 순위·점수·전주 순위와 **그 응답의 `week_start`**를 씁니다(`source: "live"`).
   - 응답에 없는 제품만 `src/data/rankings-snapshot.json`의 순위와 저장본 측정 주를 씁니다(`source: "snapshot"`).
   - 한 카테고리 응답이 실패해도 다른 카테고리의 실시간 제품은 그대로 쓸 수 있습니다. 화면에는 제품마다 실제 측정 주(`2026-52주 (2026-12-21 기준)` 등)를 표시합니다.
2. **서버 캐시** — `getDoorRankings()`는 `'use cache'` + `cacheLife({ revalidate: 7일 })` + `cacheTag('door-rankings')`. 서버에서만 `GENRANK_API_KEY`로 호출합니다.
3. **주 1회 트리거** — `vercel.json` crons: `GET /api/rankings/refresh` (매주 월요일 00:00 UTC = 09:00 KST).
   - 인증: `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron 공식 규격). 미인증·잘못된 값은 `401`.
   - **`CRON_SECRET`이 설정되지 않으면 항상 `401` (fail-closed)** — 무인증 실행이 뚫리지 않습니다.
   - 통과하면 `revalidateTag('door-rankings')`로 캐시를 무효화해 다음 요청에서 다시 읽습니다.
4. **저장본** — `src/data/rankings-snapshot.json` (2026-52주 · 2026-12-20 측정). API가 한도 초과(429)·오류·타임아웃·키 없음이면 **오류 배너 없이 제품별로 저장본과 그 측정 주를 조용히 표시**합니다.
5. **저장본 수동/크론 갱신** — `GENRANK_API_KEY=... node scripts/refresh-rankings.mjs` → 같은 형식으로 덮어씁니다. 실패하면 기존 저장본을 그대로 둡니다.
6. `DOOR_RANKINGS_MODE=snapshot`이면 API를 호출하지 않고 저장본만 씁니다. `GENRANK_API_BASE`는 로컬 검증에서만 API 주소를 바꾸는 선택 환경변수입니다.

**API 키**: `GENRANK_API_KEY`·`CRON_SECRET`은 서버에서만 `process.env`로 읽습니다. `NEXT_PUBLIC_` 접두사 없음, 클라이언트 번들·HTML 노출 0건.

## 검색 노출·OG·SSR

- `/` — title `기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정`, meta description, canonical, OG `https://genrank-geo-rx.vercel.app/og-door-check.png` 1200×630, twitter:image.
- `/p/[slug]` · `/category/[key]` · `/q/[slug]` — 각 페이지 고유 title·description·canonical·OG 이미지(`/api/og?kicker=&title=&sub=&meta=`). 첫 SSR HTML에 제목·제품·통계·GenRank 링크가 들어 있습니다.
- `/audit` — v14 분석표(`DataAudit`: 표 5개) + 치수 출처 표(`SpecSourceTable`, 16개 제품) + **원문 직접 판독 표**(9개 제품) + GenRank 원문 링크.
- `sitemap.xml` — `/`, `/audit`, 카테고리 2, 제품 9, 대표 질문 12. `robots.txt` 허용, `noindex` 없음.

## 실행 방법

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start

# 답변 집계·대표 질문 데이터 재생성 (선택)
python3 scripts/build-door-data.py /path/to/answers.jsonl src/data/door-check-data.json src/data/door-questions.json
python3 scripts/build-rankings-snapshot.py /path/to/catalog-snapshot.json src/data/rankings-snapshot.json
GENRANK_API_KEY=... node scripts/refresh-rankings.mjs

# 검증
npx tsc --noEmit && npm run lint && npm run build
```

환경변수: `GENRANK_API_KEY` (서버 전용), `CRON_SECRET` (Vercel Cron 인증, 미설정 시 갱신 API 항상 401), 선택 `DOOR_RANKINGS_MODE=snapshot`.

## 파일 구조

```
src/app/page.tsx                       첫 화면 (서버: 제품별 순위 로드 → DoorCheck)
src/app/p/[slug]/page.tsx              제품 페이지 (9)
src/app/category/[key]/page.tsx        카테고리 페이지 (2)
src/app/q/[slug]/page.tsx              대표 질문 페이지 (12)
src/app/audit/page.tsx                 AI 답변 원문 실측 분석표 (별도 페이지)
src/app/api/rankings/refresh/route.ts  주 1회 갱신 트리거 (CRON_SECRET 인증 + revalidateTag)
src/app/api/og/route.tsx               페이지별 동적 OG (1200×630)
src/app/sitemap.ts                     모든 페이지 sitemap
src/app/door-check.css                 door-check 스타일 (.dc 범위)
src/components/DoorCheck.tsx           계산기 클라이언트 컴포넌트 (평면도·판정·메모)
src/components/DataAudit.tsx           v14 분석표
src/components/SpecSourceTable.tsx     치수 출처 표
src/components/DirectReadAudit.tsx     원문 직접 판독 표
src/lib/door-calc.ts                   judge · turn · need · 평면도
src/lib/door-products.ts               제품 9종·카테고리 정적 사양 (공식 치수)
src/lib/door-rankings.ts               GenRank rankings 주 1회 캐시 + 제품별 저장본 폴백
src/lib/genrank.ts                     GenRank API v2 서버 전용 클라이언트
src/data/door-check-data.json          답변 원문 직접 판독 값 (3,496편)
src/data/door-questions.json           대표 질문 12개 데이터
src/data/rankings-snapshot.json        순위 저장본 (2026-52주, 9개 제품)
scripts/build-door-data.py             답변 집계·대표 질문 빌더
scripts/build-rankings-snapshot.py     저장본 빌더
scripts/refresh-rankings.mjs           실시간 순위 저장본 갱신
docs/direct-read-audit.md              6편·4편·추가 6종 원문 직접 판독 기록 + W2421WAMR 단종 제외 근거
public/og-door-check.png               기본 공유 이미지 1200×630
vercel.json                            주 1회 cron (0 0 * * 1)
```

## 한계

- 통과 폭 키워드는 정규식으로 센 값이라 다른 표현으로 말한 답변은 빠졌을 수 있습니다.
- 제품 자체 크기 언급 수는 사람이 원문을 직접 읽어 판정한 값입니다(근거: `docs/direct-read-audit.md`).
- 포장 크기는 확인하지 않았습니다. 문 높이, 엘리베이터, 계단, 손잡이도 계산하지 않습니다.
- 순위·측정 주는 GenRank API v2 응답(또는 저장본)을 그대로 표시하며, 응답에 없는 제품은 저장본 주를 표시합니다.
