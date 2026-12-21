# AI 1위 탈환 처방전 — GEO Action Plan

> **GenRank 공모전 개발 트랙 출품작 · 참가번호 0197**
> 단순 순위표가 아닌, GenRank.com 공개 API v2 데이터를 규칙 기반으로 분석해 **오늘 바로 실행할 GEO(Generative Engine Optimization) 액션 플랜**을 만들어 주는 웹앱입니다.
> 데이터 출처: **GenRank.com** (https://www.genrank.com)

- **배포 URL:** https://genrank-geo-rx.vercel.app
- **GitHub:** https://github.com/taehwan2450-wq/genrank-geo-rx (Public)

![홈 화면](docs/screenshots/home.png)

## 이 앱이 하는 일

업종 하나와 내 브랜드명 하나만 입력하면, GenRank.com의 한국어 인덱스(6개 AI × 주간 질문·응답 데이터)를 서버에서 분석해 아래 4가지를 한 장의 진단 리포트로 돌려줍니다.

1. **6개 AI 사각지대 진단** — ChatGPT, 네이버 AI 브리핑, Claude, Gemini, 구글 AI 개요, 네이버 AI탭별로 1위 브랜드 대비 내 브랜드 점유율을 비교하고, **가장 먼저 공략할 '빈틈 AI 채널'**을 빈틈 지수(가중치 × (1 − 1위 점유율))로 추천합니다. 상위 10개 브랜드 + 내 브랜드(10위 밖이면 `pin`)의 4주 언급 매트릭스와 업종 순위 Top 10(점수 격차·전주 대비)도 함께 보여줍니다.
2. **실제 AI 인용 출처 X-Ray** — AI 답변이 실제로 긁어가는 9개 도메인 유형별 인용 비중, 인용 Top 도메인과 그 안의 실제 인용 URL, AI 채널별 출처 인용률, 도메인 → 브랜드 인용 흐름, 동시 언급 경쟁사 그래프를 보여줍니다.
3. **오늘 바로 쓰는 1위 탈환 처방전 & 복붙 템플릿** — 인용 데이터에서 뽑은 우선순위 액션 3가지(왜 지금인가 · 오늘 할 일 · 목표 KPI · 근거 수치)와, 원클릭 복사 가능한 **FAQ 초안 · 브랜드 소개글 초안 · 비교형 답변 템플릿**을 자동 생성합니다.
4. **진단 리포트 복사/공유** — 전체 리포트를 텍스트로 복사, 같은 진단 링크 복사(`?category=...&brand=...`), Web Share 공유, 인쇄/PDF 저장을 지원합니다.

신규·미순위 브랜드도 그대로 진단할 수 있습니다. GenRank 인덱스에 없는 브랜드는 6개 AI 모두에서 언급 0건으로 가정한 '사각지대 처방전'을 만들어 줍니다. `[대괄호]`가 들어간 템플릿은 실제 매장·브랜드 정보로 바꿔 쓰도록 설계했습니다.

| ① 6개 AI 사각지대 진단 | ② 실제 AI 인용 출처 X-Ray |
| --- | --- |
| ![사각지대 진단](docs/screenshots/section-1.png) | ![인용 출처](docs/screenshots/section-2.png) |

| ③ 오늘의 처방전 & 템플릿 | ④ 복사·공유 |
| --- | --- |
| ![처방전](docs/screenshots/section-3.png) | ![복사·공유](docs/screenshots/section-4.png) |

## 빠른 시작

```bash
# 1) 의존성 설치 (Node.js 20.9 이상 / 개발·검증은 Node 22.24로 진행)
npm install

# 2) 서버 전용 환경변수 설정 (.env.local 은 .gitignore 로 제외됨)
cp .env.example .env.local
#   GENRANK_API_KEY=grk_...   ← https://www.genrank.com/api-key (Google 로그인 후 무료 발급)

# 3) 개발 서버
npm run dev

# 4) 프로덕션 빌드 & 실행
npm run build
npm start
```

### 무료 API 키 한도와 데모 스냅샷

GenRank 무료 키는 **분당 10회 / 하루 100회 / 월 1,000회** 호출 한도가 있습니다.
이 앱은 라우트 핸들러에서 응답을 메모리 캐시하고, 원클릭 예시 4개 업종(외식 프랜차이즈 · 치과 · 스터디카페 · 이커머스 플랫폼)은 **2026-12-21에 캡처한 실측 응답 스냅샷**(`src/data/samples/*.json`)으로 즉시 진단해 심사·시연 중에도 호출 한도에 걸리지 않습니다(화면에 `예시 스냅샷` 배지 표시). 그 외 업종·브랜드는 항상 실시간 API를 호출하며, 업종별 결과는 서버 메모리에 TTL 캐시됩니다 (카테고리 목록 30분, 순위·매트릭스·인용·그래프 10분).

스냅샷을 새로 고치려면:

```bash
GENRANK_API_KEY=... node scripts/capture-samples.mjs
```

## API Routes

| Route | 설명 |
| --- | --- |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` 목록을 서버 캐시하고 업종명·키·영문명 검색. 이름으로 찾지 못하면 GenRank `q` 검색(질문 텍스트 매칭)에 1회 위임. `q`가 없으면 질문·브랜드 수 기준 인기 업종 30개를 반환. |
| `GET /api/genrank/diagnose?category=services-health-dental&brand=미소플러스치과` | 서버에서 아래 GenRank API를 병렬 호출(+ 필요 시 `pin`)해 하나의 진단 JSON으로 반환. `plan.actions`, `plan.templates`, `reportText` 포함. |

`diagnose`가 호출하는 GenRank API v2 엔드포인트:

- `GET /categories/{key}/rankings?language=ko&limit=20` — 1~20위 순위·점수 격차·전주 순위
- `GET /categories/{key}/matrix?language=ko&limit=10` (+ `pin={entityId}`) — 6개 AI별 언급/시도 횟수 (4주)
- `GET /categories/{key}/citations?language=ko&limit=20&urls=3` — 9개 도메인 타입별 인용 비중 · 실제 인용 도메인·URL
- `GET /categories/{key}/graph?language=ko` — 동시 언급 경쟁사 · 도메인 → 브랜드 인용 흐름
- `GET /categories/{key}/questions?language=ko&limit=12` — 실제 AI 질문(FAQ 초안 재료, 실패해도 진단은 계속)
- `GET /entities/search?language=ko&q={brand}` — 내 브랜드 → GenRank 엔티티 자동 매칭

## 보안 · 개인정보

- **`GENRANK_API_KEY`는 서버에서만 사용합니다.** `src/lib/genrank.ts`의 `genrankGet()`이 `process.env.GENRANK_API_KEY`를 `Authorization: Bearer` 헤더에 넣어 호출하며, 클라이언트 컴포넌트·응답 JSON·번들 어디에도 키가 들어가지 않습니다.
- `.gitignore`가 `.env*`를 제외합니다(`.env.example`만 예시로 커밋).
- 공유 링크에는 업종 키와 브랜드명만 담기고, API 키나 내부 데이터는 포함되지 않습니다.
- 서버는 429(호출 한도) · 401/403(키 오류) · 404(없는 업종) · 5xx(GenRank 장애)를 한국어 안내 메시지로 변환합니다.
- 입력값 검증: 카테고리 키 `^[a-z0-9][a-z0-9-]{1,80}$`, 브랜드명 60자 이하.

## 기술 스택 & 구조

- **Next.js 16.5** (App Router, Turbopack, Route Handlers, Cache Components)
- **React 19 / TypeScript 5 / Tailwind CSS 4**
- 추가 런타임 의존성 없음 (아이콘·차트는 인라인 SVG와 CSS로 구현)
- `scripts/capture-samples.mjs` — 예시 업종 스냅샷 캡처(개발용, API 키는 환경변수로만 입력)

```
src/
  app/
    api/genrank/categories/route.ts   # 업종 검색
    api/genrank/diagnose/route.ts     # 종합 진단
    layout.tsx · page.tsx · globals.css · icon.svg
  components/
    DiagnosisApp.tsx                  # 홈(검색·예시·로딩·에러)
    CategoryPicker.tsx                # 업종 검색 콤보박스 (레이스 컨디션 가드 포함)
    ResultView.tsx                    # 결과 컨테이너
    ResultHeader.tsx                  # 진단 요약 헤더
    BlindSpotSection.tsx              # ① 6개 AI 사각지대 + 언급 매트릭스
    CitationsSection.tsx              # ② 인용 유형·도메인·URL·그래프
    PrescriptionSection.tsx           # ③ 처방전 액션 3개 + 복붙 템플릿
    ShareSection.tsx                  # ④ 리포트·링크 복사 / 공유 / 인쇄
  lib/
    genrank.ts                        # 서버 전용 GenRank API v2 클라이언트 (캐시·에러 변환)
    diagnosis.ts                      # 4개 API 병렬 호출 → 채널·인용·그래프 분석 → 처방전 생성
    labels.ts                         # 채널명 매핑 · 인용 유형 라벨 · 포맷터
    types.ts · examples.ts
  data/
    categories-snapshot.json          # 업종 목록 스냅샷(라이브 실패 시 폴백)
    samples/*.json                    # 예시 4개 업종 실측 응답 스냅샷
```

## 배포 (Vercel)

- Vercel 프로젝트 `genrank-geo-rx` (team `dddd-9eb6`)가 GitHub `main` 브랜치와 연결되어 있으며, `main`에 푸시할 때마다 자동으로 프로덕션 배포됩니다.
- 환경변수 `GENRANK_API_KEY`는 Vercel 프로젝트의 **Production / Preview** 환경에 `Sensitive` 타입으로 등록되어 있으며, 이 저장소에는 값이 없습니다.
- 이 저장소를 다른 Vercel 계정으로 직접 배포하려면: `vercel.com/new`에서 저장소 Import → Environment Variables에 `GENRANK_API_KEY` 입력 → Deploy.
- 2026-12-21 배포 후 `https://genrank-geo-rx.vercel.app`에서 예시 스냅샷 진단·실시간 API 진단(임플란트/오스템임플란트)·모바일 화면·리포트 복사를 Playwright로 검증했고 콘솔 에러 0건이었습니다.

## 검증

- `npm run build` 통과, `tsc --noEmit`·`eslint` 경고 0
- 로컬 프로덕션 서버(`next start`)에서 Playwright로 홈 → 예시 진단 → 리포트/FAQ 클립보드 복사 → 공유 링크 재진입 → 실시간 API 진단(임플란트·오스템임플란트) → 미순위 브랜드 진단 → 모바일 뷰까지 E2E 확인, 콘솔 에러 0
- 배포 URL(`https://genrank-geo-rx.vercel.app`)에서도 동일하게 예시 진단·실시간 진단·모바일 뷰·리포트 복사를 검증
- 스크린샷: `docs/screenshots/`

## 데이터 출처 및 고지

- 모든 순위·AI 언급·인용·동시 언급 수치는 **GenRank.com** 공개 API v2의 한국어 인덱스(주간, 일요일 시작)에서 가져옵니다.
- 화면 상단·각 섹션 푸터·리포트 텍스트·템플릿 초안에 **`출처: GenRank.com`** 링크를 표시합니다.
- 이 서비스는 GenRank.com 공식 사이트가 아닌 **GenRank 공모전 개발 트랙 출품 웹앱(참가번호 0197)**입니다.
- 처방전과 템플릿은 위 데이터를 규칙 기반으로 해석해 자동 생성한 초안이며, 실제 브랜드 정보(`[대괄호]` 부분)는 사용자가 채워 넣어야 합니다.
