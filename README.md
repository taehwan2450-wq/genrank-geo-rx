# 기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정

**AI가 추천한 냉장고·세탁건조기·TV가 우리 집 현관문, 복도, 방문을 통과하는지** 폭 세 개만 넣으면 파란 평면도 위에서 확인하는 도구입니다. 배송 상자가 움직이다가 막히는 곳에 멈추고 **몇 cm 모자란지** 알려 주며, 주문 전에 판매처에 보낼 메모까지 복사해 줍니다. (GenRank 2027 · 참가번호 0197 · 개발 트랙)

- **브랜치**: `feat/door-check` — 첫 화면을 새 콘셉트 시제품(`attachments/2026-12-23/door-check-*.html`)으로 교체한 미리보기 브랜치입니다. **`main`(v14 「내 원룸에 진짜 들어가?」)은 건드리지 않았고**, `main`으로 되돌리면 v14 그대로입니다.
- **이 브랜치에서는 `main` 프로덕션 배포나 GenRank 공모전 제출을 하지 않았습니다.** Vercel Preview 배포만 사용합니다.
- **누가·언제**: AI가 추천한 가전을 결제하기 전날 밤, "이거 우리 집 현관 들어가나?"가 걱정되는 사람.
- **숫자는 전부 실측·가정 구분**: 아래 '데이터 실측'은 GenRank.com AI 답변 원문 3,496편에서 직접 센 값이고, `포장과 손 여유 6cm`·`문짝 제거 시 +4cm`는 화면에도 표시된 **가정값**입니다. "통과 보장" 같은 표현은 쓰지 않습니다.

## 첫 화면 구성 (`/`)

1. **제목·부제** — `기사님이 그냥 돌아갔습니다` / `AI가 추천한 가전, 우리 집 문은 통과할까요?`
2. **평면도(SVG)** — 현관문 → 복도 → 방문을 제품 상자가 지나가는 애니메이션. 막히면 그 자리에 멈춰 `N cm 걸려요/모자라요` 표시.
3. **판정 박스(`#verdict`)** — 예: `방문에서 1cm 걸려요 · 포장까지 76cm인데 방문은 75cm예요.` + 1클릭 해결 버튼(`방문 문짝을 떼면 통과`, `포장을 풀고 옮기면 통과`, `다시 옮겨 보기` 등).
   - **판정 박스 바로 아래 한 줄**: `이 제품이 나온 AI 답변 25편 중 크기를 말한 답변 6편 · GenRank 원문 보기 ↗` (제품을 고르면 `https://www.genrank.com/ko-kr/e/{slug}` 링크. 직접 입력 모드에서는 이 줄을 숨깁니다.)
4. **무엇을 들이나요?** — GenRank 순위에서 온 제품 3종(LG 트롬 워시콤보 · LG B182W13 · 삼성 S95H 65형) + 직접 입력. 각 버튼에 `세탁건조기, 대형 가전 11위`처럼 카테고리 순위 표시.
5. **세 군데만 재세요** — 현관문 / 복도 / 방문 폭과 포장·손 여유(6cm는 가정). 원룸 체크박스.
6. **주문 전에 보낼 메모** — 제품·측정값·모자란 cm를 문장으로 만들고 `메모 복사`.
7. **하단 데이터 섹션** — 큰 숫자 `17편`(통과 폭·반입 표현이 나온 답변 수), 제품별 바 차트(`25편 중 6편` · `8편 중 4편` · `13편 중 0편`), GenRank 항목 원문 링크 3개.
8. **푸터** — `출처: GenRank.com`, 측정 주, 가정값 고지, 가정·한계 안내, **`/audit` 분석표 링크**.

마지막 상태는 `localStorage('door1')`에 저장되어 다시 열면 복원됩니다.

## 통과 계산 (`src/lib/door-calc.ts`, 시제품 그대로)

- **입력**: 제품 가로 w · 깊이 d(제조사 공식 규격, cm), 현관문 문 폭, 복도 폭, 방문 폭, 포장 여유 `pad`(기본 6cm).
- **계산**: 제품을 세운 채 `W=w+pad, D=d+pad`, 짧은 변 `T`, 긴 변 `L`.
  - 원룸: 직선으로 통과하는지만 봄.
  - 방이 있으면 ① 그대로 미끄러지기 ② 돌려서 미끄러지기 ③ 복도→방문 직각 코너에서 돌리기(`turn(a, b, L, T)`: 각도 0~90°를 0.5°씩 보며 막히는 첫 각도를 찾고, `need()`로 복도/방문을 몇 cm 넓혀야 통과하는지 계산).
- **가정값(화면 표시 유지)**: 포장과 손 여유 **6cm**, 문짝을 떼면 폭 **+4cm**.
- **보지 않는 것**: 문 높이, 엘리베이터, 계단, 손잡이 → 화면 푸터에 `구매 전에 판매처에 확인하세요`라고 고지.

## 데이터 실측 — AI 답변 원문 3,496편 (2026-11-29 ~ 2026-12-20, 185개 질문)

원본: GenRank API v2 `GET /api/v2/questions/{slug}/results?language=ko&week={week}` 응답을 정규화한 `answers.jsonl`(정상 3,496편).
집계 스크립트: `scripts/build-door-data.py` → `src/data/door-check-data.json`.

### 「통로 폭을 말한 답변 4편」 재검증 (2026-12-23)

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
| 브리프 6종(통로 폭·통로폭·복도 폭·현관 폭·문 폭·반입)만 합치면 | 13편 |
| `통로 폭`만 정확히 찾으면 | 2편 |
| v14 정의(`통로·동선·보행` + `폭·너비·공간·확보`) | 4편 (= 통로 폭 2 + 동선 확보 2) |
| 문 열림·도어 반경 (v14 정의) | 110편 |

→ 기존 화면의 `4편`은 v14 정의(동선 확보 포함)의 값이었고, 유사 표현을 모두 넓혀 다시 세면 **17편**입니다. 첫 화면은 17편과 함께 항목별 값·`통로 폭만 정확히 찾으면 2편`을 함께 표시합니다. `/audit` 분석표에는 두 정의가 다르다는 설명을 달았습니다.

### 제품 3종 재검증

| 제품 | 전체 등장 답변 | 이름 ±200자 안에 cm·mm 수치 | (참고 ±120자) | GenRank 순위(2026-52주) |
|---|---:|---:|---:|---|
| LG 트롬 워시콤보 (`lg-트롬-오브제컬렉션-워시콤보`) | 25편 | 6편 | 3편 | 대형 가전 11위 |
| LG B182W13 (`lg-b182w13`) | 8편 (`B182W13` 정확 일치) | 4편 | 4편 | 대형 가전 13위 |
| 삼성 S95H 65형 (`samsung-s95h-oled`) | 13편 | 0편 | 0편 | TV 1위 |

- `B182W13`을 `B182 계열`까지 넓히면 12-20 Gemini 답변 1편이 더해져 9편이 됩니다(화면은 정확 일치 8편, v14와 동일 정의).
- '이름 근처' 기준은 v14 `item_spec_table.json`과 같은 **±200자 창**입니다. ±120자로 좁히면 워시콤보만 3편이 됩니다.

## 주 1회 순위 갱신 구조

| GenRank API v2 경로 | 쓰임 |
|---|---|
| `GET /categories/products-home-appliances-major/rankings?language=ko&limit=50` | 대형 가전 순위(워시콤보 11위 · B182W13 13위) |
| `GET /categories/products-electronics-tvs/rankings?language=ko&limit=50` | TV 순위(삼성 S95H OLED 1위) |
| `GET /api/v2/questions/{slug}/results?language=ko&week={week}` | 답변 원문 3,496편 집계(npm 스크립트로 재집계할 때) |

1. **서버 캐시 (`src/lib/door-rankings.ts`)** — `getDoorRankings()`는 `'use cache'` + `cacheLife({ revalidate: 7일 })` + `cacheTag('door-rankings')`. 서버에서만 `GENRANK_API_KEY`로 호출합니다.
2. **주 1회 트리거** — `vercel.json` crons: `GET /api/rankings/refresh` (매주 월요일 00:00 UTC = 09:00 KST)가 캐시 태그를 무효화하면 다음 요청에서 다시 읽습니다. (Vercel Cron은 프로덕션 배포에서 동작합니다. 이 브랜치의 Preview에서는 시간 기반 재검증이 적용됩니다.)
3. **저장본 스냅샷** — `src/data/rankings-snapshot.json` (2026-52주 · 2026-12-20 측정). API가 한도 초과(429)·오류·타임아웃·키 없음이면 **오류 배너 없이 저장본과 그 측정 주를 조용히 표시**합니다. 푸터에는 측정 주차(`GenRank 측정 주차 2026-52주 (2026-12-21 기준 · 측정 주간 2026-12-20 ~ 2026-12-26)`)가 나옵니다.
4. **저장본 수동/크론 갱신** — `GENRANK_API_KEY=... node scripts/refresh-rankings.mjs` → 같은 형식으로 `src/data/rankings-snapshot.json`을 덮어씁니다. 실패하면 기존 저장본을 그대로 둡니다.
5. `DOOR_RANKINGS_MODE=snapshot`이면 API를 호출하지 않고 저장본만 씁니다.

**API 키**: `GENRANK_API_KEY`는 서버 모듈에서만 `process.env`로 읽습니다. `NEXT_PUBLIC_` 접두사 없음, 클라이언트 번들·HTML 노출 0건.

## 검색 노출·OG·SSR

- `/` — title `기사님이 그냥 돌아갔습니다 — AI 추천 가전, 우리 집 현관·복도·방문 통과 판정`, meta description, canonical, **OG `https://genrank-geo-rx.vercel.app/og-door-check.png` 1200×630** (`public/og-door-check.png`, `/api/og`에서 생성), twitter:image.
- **첫 SSR HTML**(약 36KB)에 제목, 대표 통계 `17편`, 제품 3종 이름·순위·답변 수(`25편 중 6편` 등), GenRank 원문 링크(`/ko-kr/e/{slug}` 3개 + `/ko-kr/c/{key}` 2개), `출처: GenRank.com`, 가정값 고지, `/audit` 링크가 바로 들어 있습니다.
- `/audit` — v14 분석표(`DataAudit`: 원문 3,496편 항목별 표, 설치 공간 키워드, 질문 스포트라이트, 인용 원문, 축 뒤바뀜, 모델별 누락률, 부분집합) + 치수 출처 표(`SpecSourceTable`, 16개 제품)를 옮긴 페이지. GenRank 원문 링크(`/ko-kr/q/{slug}` 8개 고유 · `/ko-kr/e/{slug}` 16개 고유 · `/ko-kr/c/{key}` 8개)를 모두 유지합니다.
- `sitemap.xml` (`/`, `/audit`), `robots.txt` 허용, `noindex` 없음.

## 실행 방법

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm run start

# 답변 집계·순위 저장본 재생성 (선택)
python3 scripts/build-door-data.py /path/to/answers.jsonl src/data/door-check-data.json
python3 scripts/build-rankings-snapshot.py /path/to/catalog-snapshot.json src/data/rankings-snapshot.json
GENRANK_API_KEY=... node scripts/refresh-rankings.mjs

# 검증
npx tsc --noEmit && npm run lint && npm run build
```

환경변수: `GENRANK_API_KEY` (서버 전용), 선택 `DOOR_RANKINGS_MODE=snapshot`.

## 파일 구조

```
src/app/page.tsx                     첫 화면 (서버: 순위 로드 → DoorCheck)
src/app/door-check.css               시제품 스타일 (.dc 범위)
src/app/audit/page.tsx               v14 데이터 실측 분석표 (별도 페이지)
src/app/api/rankings/refresh/route.ts 주 1회 갱신 트리거 (revalidateTag)
src/app/api/og/route.tsx             동적 OG (1200×630)
src/components/DoorCheck.tsx         첫 화면 클라이언트 컴포넌트 (평면도·판정·메모)
src/components/DataAudit.tsx         v14 분석표
src/components/SpecSourceTable.tsx   치수 출처 표
src/lib/door-calc.ts                 judge · turn · need · 평면도 (시제품 로직)
src/lib/door-rankings.ts             GenRank rankings 주 1회 캐시 + 저장본 폴백
src/data/door-check-data.json        답변 원문 재검증 값 (3,496편)
src/data/rankings-snapshot.json      순위 저장본 (2026-52주)
scripts/build-door-data.py           답변 집계 빌더
scripts/build-rankings-snapshot.py   저장본 빌더
scripts/refresh-rankings.mjs         실시간 순위 저장본 갱신
public/og-door-check.png             공유 이미지 1200×630
vercel.json                          주 1회 cron (0 0 * * 1)
```

## 이 브랜치에서 하지 않은 것

- `main` 브랜치 수정·강제 푸시 (v14 복원 가능)
- `main` 프로덕션 배포, GenRank 공모전 제출
- 확인되지 않은 숫자·"통과 보장" 표현 추가
