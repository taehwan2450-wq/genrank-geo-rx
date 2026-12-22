# AI 거품 판독기 — 사람들(한국어 위키 30일 실제 조회수) vs AI 6곳 (v10.1)

> **한 줄 정의**: AI 6곳이 먼저 추천하는 순위(GenRank.com)와 한국어 위키백과 최근 30일 실제 조회수(사람들)를 정면 대조해 **AI만 미는 거품**과 **AI가 놓친 진짜 인기(보석)**를 찾아내는 판독기.
> **누가·언제**: 주 1회 콘텐츠 캘린더를 짜는 1인 마케터·에디터가 월요일 오전 9시, AI가 미는 주제가 실제 대중도 찾는지 10초 만에 검증할 때 엽니다.
> GenRank 개발·영상 공모전 2027 출품작 · 참가번호 0197 · 배포 https://genrank-geo-rx.vercel.app · GitHub https://github.com/taehwan2450-wq/genrank-geo-rx · 시연 영상 https://youtu.be/eWOXFRg4V-Y · 측정 2026-52주(2026-12-21 기준) · 위키 30일 2026-11-21 ~ 2026-12-20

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

## 실제 화면 — 데스크톱 1280×900 · 모바일 390×844 실캡처 (`docs/screenshots/` = `public/screenshots/`)
| 데스크톱 첫 화면 — 상태 바 + 대조 카드 2장 + 바로 할 일 버튼 | 모바일 첫 화면 390×844 — 스크롤 없이 거품·보석 2장 |
| --- | --- |
| ![v10.1 데스크톱 첫 화면](docs/screenshots/v101-desktop-first.png) | ![v10.1 모바일 첫 화면](docs/screenshots/v101-mobile-first.png) |

| 데스크톱 행 확장 — 30일 스파크라인 + AI 6채널 언급 + 바로 할 일(제목 3안 펼침) | 모바일 행 확장 390×844 — 저장됨 + 제목 3안 |
| --- | --- |
| ![v10.1 데스크톱 행 확장](docs/screenshots/v101-desktop-expanded.png) | ![v10.1 모바일 행 확장](docs/screenshots/v101-mobile-expanded.png) |

| 전 업종 총결산 — 가장 큰 AI 거품 TOP 3 / 가장 아까운 보석 TOP 3 | 공유 결과 카드 `/bubble/{업종}/{항목}` + 동적 OG 1200×630 |
| --- | --- |
| ![v10.1 전 업종 총결산](docs/screenshots/v101-desktop-cross.png) | ![v10.1 공유 카드](docs/screenshots/v101-desktop-share.png) |

| 모바일 공유 카드 | 모바일 K-드라마 탭 전환 | 모바일 빈 결과 | 모바일 404 |
| --- | --- | --- | --- |
| ![v10.1 모바일 공유 카드](docs/screenshots/v101-mobile-share.png) | ![v10.1 모바일 K-드라마](docs/screenshots/v101-mobile-kdrama.png) | ![v10.1 모바일 빈 결과](docs/screenshots/v101-mobile-empty.png) | ![v10.1 모바일 404](docs/screenshots/v101-mobile-notfound.png) |

- 실배포 라이브 캡처: `v101-live-desktop.png` · `v101-live-mobile.png` (`downloads/genrank-v101-live-desktop.png` · `downloads/genrank-v101-live-mobile.png`와 동일).
- 저장소 원본 11장: `v101-desktop-first.png` · `v101-desktop-expanded.png` · `v101-desktop-cross.png` · `v101-desktop-share.png` · `v101-desktop-kpop.png` · `v101-mobile-first.png` · `v101-mobile-expanded.png` · `v101-mobile-share.png` · `v101-mobile-kdrama.png` · `v101-mobile-empty.png` · `v101-mobile-notfound.png` (`docs/screenshots/` = `public/screenshots/`). 대표 2장은 `downloads/genrank-v101-desktop.png`, `downloads/genrank-v101-mobile.png`에도 복사했습니다.
- 디자인: 종이 `#f2eee4` · 잉크 `#1c1917` · 카드 `#fbf9f3` · **적/청 한 쌍만**(거품 `#b3261e`, 보석 `#1d4ed8`) · 제목 세리프(Noto Serif KR 계열) · 수치 모노스페이스 · 그라데이션·이모지 남발·그림자 카드 격자 없음.

## v10.1에서 고친 것 5가지 (2026-12-22, v10 47.8/80 → 5개 항목 복구)

1. **홈 `/` `og:image` 완전 복구(검색 노출)**: `src/app/page.tsx`의 `metadata.openGraph`가 `layout.tsx`를 덮어쓰며 `images`가 빠지던 버그를 고쳐 `metadataBase` · `openGraph.images` · `twitter.images`를 모두 절대 URL `https://genrank-geo-rx.vercel.app/og-v10.png`(1200×630)로 명시했습니다. 배포 후 `curl https://genrank-geo-rx.vercel.app/` 첫 HTML에 `<meta property="og:image" content="https://genrank-geo-rx.vercel.app/og-v10.png"/>` · `og:image:width 1200` · `og:image:height 630` · `twitter:image`가 실제로 출력됩니다.
2. **첫 HTML(SSR)에 모든 GenRank 항목 링크(GenRank.com 연결)**: 1:1 괴리 순위표 14개 행의 요약(`<summary>`)마다 해당 `https://www.genrank.com/ko-kr/e/{slug}` 원문 링크(`genrank.com ↗`)를 서버 렌더하고, 업종 헤더 옆에 `https://www.genrank.com/ko-kr/c/{categoryKey}` 카테고리 원문 링크를 붙였습니다. 첫 HTML에 `genrank.com/ko-kr/e/` 링크 태그 **30개(고유 14개 항목 + 카드 2장)** · 카테고리 링크 2개.
3. **README 최상단 25줄 안에 핵심 3요소(안정성)**: 타이틀 직후에 한 줄 정의 + **누가·언제**(월요일 오전 9시 1인 마케터·에디터) + **로컬 실행 3줄**(`.env.local` 키, `npm install && npm run dev`, `npm run build`) + **사용한 GenRank API v2 · Wikimedia Pageviews API 표** + **모바일/데스크톱 실캡처**를 모두 배치했습니다.
4. **“바로 할 일” 한 줄 액션 3종(핵심 기능)**: 대조 카드 2장과 행 확장 상세에 실행 버튼을 추가했습니다 — ① **콘텐츠 제목 3안 만들기**(실측 숫자·격차로 제목 3개 생성, 예 `AI는 1위라는데 실제 조회수는 1,483회? 송가인·이미자 데이터 비교`, 제목별·3안 모두 원클릭 복사) ② **주목 항목 저장**(localStorage 추적함 `bubble-watch-v1`에 저장, 다음 주 2026-53주 재측정 때 변화 확인) ③ **다음 주 점검 일정**.ics 다운로드(2026-12-28 09:00 KST = `DTSTART:20261228T000000Z`, `TRIGGER:-PT30M` 30분 전 알림). 행 확장의 버튼은 `<details>`가 실제로 열릴 때만 마운트해 첫 HTML을 가볍게 유지합니다.
5. **재방문 상태 바 & 페르소나 부제(사용자와 문제)**: 첫 화면 최상단에 얇은 에디토리얼 상태 바 — `2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 N건 · 다음 측정 D-6(12.28)`. 저장 항목이 있으면 N건을 눌러 목록을 열고, 저장 항목의 주차가 지금 주차와 다르면 주황 배지(`#c2410c`) `새 주차 · 저장 항목 보기`가 떠서 바로 재측정할 수 있습니다. 부제는 “월요일 오전 콘텐츠 기획 전, AI가 미는 1위를 한국어 위키 30일 조회수로 10초 검증합니다.”로 누가·언제를 고정했습니다.

## 첫 화면에서 바로 보이는 것 (10초 영수증)

1. **헤더 1줄 + 에디토리얼 상태 바 1줄 + H1 1줄 + 누가·언제 부제 + 업종 탭 8개**(가로 스크롤, 44px 터치) — 기본 업종은 거품·보석 대비가 가장 선명한 **트로트**.
   - 상태 바: `2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 N건 · 다음 측정 D-6(12.28)` (데스크톱 1줄, 모바일 2줄, 문서 가로 오버플로 0). 새 주차가 감지되면 주황 배지 `새 주차 · 저장 항목 보기`.
   - 부제: “월요일 오전 콘텐츠 기획 전, AI가 미는 1위를 한국어 위키 30일 조회수로 10초 검증합니다.”
2. **대조 카드 2장**(데스크톱·모바일 모두 스크롤 없이 844px 안 — 모바일 보석 카드 끝 790px):
   - **AI 거품 1위(과대 추천)** — “AI는 **1위**라는데, 30일 위키 조회수는 **1,483회**(대중 13위) · 격차 **+12계단**” (송가인 · 트로트)
   - **AI가 놓친 1위(저평가 보석)** — “사람들은 30일 동안 **6,919회**나 찾았는데, AI는 겨우 **14위**(대중 2위) · 격차 **−12계단**” (이미자 · 트로트)
   - 각 카드에 **GenRank 원문 링크(`genrank.com/ko-kr/e/…`) + 위키백과 문서 링크(`ko.wikipedia.org/wiki/…`)**와 **바로 할 일 3버튼**(콘텐츠 제목 3안 만들기 · 주목 저장 · 다음 주 점검 .ics), `이 결과 카드로 공유하기 →` 링크.
3. **1:1 괴리 순위표** — AI 순위 · 위키 30일 조회수 · 대중 순위 · 괴리 바(적=거품, 청=보석) · 격차. **모든 행 요약에 해당 GenRank 항목 원문 링크(`genrank.com ↗`)가 첫 HTML에 그대로 있습니다.** 업종 헤더 옆에는 `GenRank 카테고리 원문 ↗`(`genrank.com/ko-kr/c/{key}`). 행을 누르면(네이티브 `<details>`, JS 없이도 열림):
   - 최근 30일 **실제 일별 조회수 스파크라인(SVG)** 과 최고일·최근일·일평균
   - **GenRank AI 6채널 언급**(GPT-6 Luna · Naver AI Briefing · Claude Haiku 5.5 · Gemini 3.5 Flash-Lite · Google AI Overviews · Naver AI Tab — `mentions/trials` 실측)
   - **GenRank 실측 질문 요약**(포함률·평균 순위)
   - **출처 링크 2종** + **바로 할 일 3버튼**(제목 3안 열림·복사, 주목 저장, .ics 다운로드 — 펼칠 때 마운트) + **“이 결과 카드 공유하기”**(`/bubble/{업종}/{항목}` + 동적 `/api/og` PNG) + 링크 복사
4. **전 업종 총결산** — 업종을 바꾸지 않아도 보이는 횡단 발견: **가장 큰 AI 거품 TOP 3 / 가장 아까운 보석 TOP 3**.
5. **푸터**에 데이터 출처·API 엔드포인트·실시간/스냅샷 상태·집계 제외 원칙을 명시.

## 실제 외부 API (키 불필요 / 서버 전용)

### 1) Wikimedia Pageviews API — 사람들(한국어 위키백과 최근 30일 실제 조회수)
```
GET https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/ko.wikipedia/all-access/user/{encodeURIComponent(articleTitle)}/daily/{YYYYMMDD00}/{YYYYMMDD00}
User-Agent: GenRankBubbleDetector/1.0 (https://genrank-geo-rx.vercel.app; contact: taehwan2450@gmail.com)
```
- `user` 트래픽(봇 제외)의 일별 조회수를 합산합니다. UTC 날짜 기준으로 **UTC 오늘−1일까지 31일을 요청해 마지막 30일**만 사용하며, 실제 응답에 들어 있는 첫날~마지막 날을 화면 라벨에 그대로 표시합니다(현재 `2026-11-21 ~ 2026-12-20`).
- 한국어 위키백과 문서 제목 매핑은 엔티티별로 실제 문서를 확인해 고정했습니다(예: `기생충`→`기생충 (영화)`, `Samsung Electronics`→`삼성전자`, `박지현`→`박지현 (가수)`, `Big Bang`→`빅뱅 (음악 그룹)`, `One Hundred Years of Solitude`→`백년 동안의 고독`, `지금 이 순간을 살아요 (When Life Gives You Tangerines)`→`폭싹 속았수다`). 문서가 없거나 동음이의로 특정할 수 없는 항목은 **억지로 추정하지 않고 “위키 집계 제외”**로 표시합니다(하녀 · 넷플릭스 · 시바이누 · BNB · 페페 · HYPE · 한국필립모리스 · 구글코리아 · 나의 눈부신 친구 — 9개).
- 실시간 호출이 2.6초 안에 실패하면 같은 날 실측 스냅샷으로 폴백하고 화면에 `스냅샷 YYYY-MM-DD 기준`을 표시합니다. 서버 메모리 캐시 6시간.

### 2) GenRank API v2 — AI 6곳 추천 순위 (서버 환경변수 `GENRANK_API_KEY` 만 사용, 절대 노출 금지)
| 용도 | 엔드포인트 |
| --- | --- |
| 업종별 AI 순위(상위 14개, 주간 한국어 인덱스) | `GET https://www.genrank.com/api/v2/categories/{key}/rankings?language=ko&limit=14` |
| 항목별 AI 채널 언급·실측 질문·업종 4주 언급 | `GET https://www.genrank.com/api/v2/entities/{id}/overview?language=ko` |
| AI 6채널 이름·가중치 | `GET https://www.genrank.com/api/v2/models?language=ko` |
| 업종 목록·브랜드 수·질문 수 | `GET https://www.genrank.com/api/v2/categories?language=ko` |
- 순위는 15분 서버 캐시, 실패 시 같은 날 실측 스냅샷 순위로 폴백(푸터에 `실시간`/`스냅샷 폴백` 표시).
- 비교 정의: **대중 순위** = 그 업종 표에 실린 위키 문서 연결 항목들(업종당 10~14개)의 30일 조회수 순위. **격차** = 대중 순위 − AI 순위(+면 AI가 과대 추천=거품, −면 AI가 놓친 보석).
- 모든 화면에 **측정 주차**(2026-52주)와 **출처 GenRank.com**을 표기합니다.

## 실측 수치표 (2026-12-22 생성 · `src/data/bubble-snapshot.json` — 전부 실제 API 응답)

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

### 기본 업종 ‘트로트’ 1:1 괴리 순위표 전체 (14행)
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

### 직접 확인할 발견 3건
1. **AI 1위 송가인, 사람들의 위키 조회는 14명 중 13위** — GenRank AI 6곳의 트로트 1위는 송가인(1,483회)이지만, 30일 위키 조회수 1위는 이찬원(7,052회)이고 이미자(6,919회)는 AI 14위에 머물러 격차 −12계단입니다.
2. **K-Pop: AI 3위 스트레이 키즈 vs 사람들의 1위 리센느(13,612회)** — 리센느는 AI 11위(격차 −10계단)인데 30일 위키 조회수는 카테고리 전체 1위로, AI 추천과 대중 관심의 간극이 가장 컸습니다.
3. **K-드라마: AI 2위 갯마을 차차차(+10계단) vs AI 12위 첫사랑(−10계단)** — AI는 갯마을 차차차를 2위로 미는 반면, 사람들은 30일 동안 첫사랑(1,920회)을 훨씬 더 찾아봤습니다. 암호화폐에서는 AI 3위 Solana의 위키 조회수가 30일 10회에 그쳤습니다.

## 화면 메타데이터(`generateMetadata`) 경로
| 주소 | `generateMetadata` 위치 | 실측 title / canonical / `og:image` |
| --- | --- | --- |
| `/` (기본 트로트) · `/?c={업종}` | `src/app/page.tsx` (`metadata`) + `src/app/layout.tsx` | `AI 거품 판독기 — 사람들(위키백과) vs AI 6곳 | GenRank 2027` · canonical `/` · `og:image = https://genrank-geo-rx.vercel.app/og-v10.png` (1200×630 절대 URL) · `twitter:image` 동일 · `metadataBase` 명시 |
| `/bubble/{업종}/{항목}` 공유 결과 카드 (112개 중 위키 연결 103개 정적 생성) | `src/app/bubble/[category]/[entity]/page.tsx` `generateMetadata` | 예: `송가인 — AI 1위 vs 대중 13위 (+12계단) | AI 거품 판독기` · canonical `/bubble/content-music-trot/송가인` · `og:image = /api/og?layout=bubble&cat=트로트&entity=송가인&ai=1&pub=13&views=1483&gap=12&week=2026-52주&from=2026-11-21&to=2026-12-20` (200 `image/png`, 1200×630) |
| `/api/og` 동적 OG | `src/app/api/og/route.tsx` | `layout=bubble` 결과 카드 1200×630 PNG (예: 43,000바이트) · 기본 범용 레이아웃도 유지 |
| `/sitemap.xml` | `src/app/sitemap.ts` | 홈 + 8개 업종 `?c=` + 공유 카드 103개 |
| 과거 주소 `/c/{업종}` | `next.config.ts` redirects | 이전 예시 업종 5개 → `/`, 그 외 `/c/{업종}` → `/?c={업종}` (307). `/b/*`·`/q/*`·`/play/*`·`/design` → `/` |

## 서버 라우트
| 라우트 | 하는 일 |
| --- | --- |
| `GET /api/bubble?category={key}` | 판독 보드 JSON — 실시간 GenRank 순위(15분 캐시) + Wikimedia 30일 조회수(6시간 캐시, 실패 항목 스냅샷 폴백). 없는 업종은 404 `{ ok:false, code:"UNKNOWN_CATEGORY" }` |
| `GET /api/bubble?summary=1` | 전 업종 총결산(거품/보석 TOP 3) JSON |
| `GET /api/og?layout=bubble&…` | 동적 공유 카드 PNG(1200×630). 기본 `title/sub/badge/…` 레이아웃도 지원 |
| `GET /api/bubble` 외 | 화면은 서버 컴포넌트에서 직접 `getBubbleBoard()` 를 호출(같은 캐시·폴백 로직 공유) |

## 로컬 실행 · 검증
```bash
git clone https://github.com/taehwan2450-wq/genrank-geo-rx.git && cd genrank-geo-rx
echo "GENRANK_API_KEY=grk_..." > .env.local   # API 키 발급: https://www.genrank.com/api-key (서버 환경변수만)
npm install && npm run dev                     # http://localhost:3000
npm run build                                  # 프로덕션 빌드(정적 120페이지)
```
- 선택 환경변수: `BUBBLE_SNAPSHOT_ONLY=1`(GenRank 실시간 호출 끄기), `BUBBLE_WIKI_LIVE=0`(Wikimedia 실시간 호출 끄기) — 테스트·호출 한도 절약용.
- 검증 기록(v10.1, 2026-12-22):
  - `npx tsc --noEmit` ✓ · `npm run lint` ✓ · `npm run build` ✓ (**정적 120페이지** — 공유 카드 110 paths 포함)
  - `node projects/genrank-geo-rx-research/verify101.mjs` — **42/42 ✓**: 홈 200 · 홈 HTML **390,424바이트(< 400KB)** · 첫 HTML `og:image`/`twitter:image` 절대 URL(1200×630) · 첫 HTML `genrank.com/ko-kr/e/` 태그 **30개(고유 14개)** · 행 요약 14개 모두 GenRank 링크 · 카테고리 링크 · 상태 바 `2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 0건 · 다음 측정 D-6(12.28)` · 대조 카드 값 · 카드 액션 버튼 3종 · API 키 미노출 · `/?c=content-music-kpop` 전환 · 없는 업종 빈 UI · `/api/bubble` 200/404/요약 · `/api/og` 200 `image/png` · `/og-v10.png` 200 `image/png` · 공유 페이지 200·OG 메타·canonical · 과거 `/c/…` 307 · sitemap/robots 200
  - `node projects/genrank-geo-rx-research/e2e101.mjs` — Playwright **66/66 ✓**, 콘솔 에러 0: 제목 3안 생성(`AI는 1위라는데 실제 조회수는 1,483회? 송가인·이미자 데이터 비교`)·클립보드 복사(1안·3안 모두)·주목 저장(카운트 0→1→2, 새로고침 유지, 패널 목록, 새 주차 주황 배지 `rgb(194,65,12)`·재측정 필요, 삭제)·`.ics` 다운로드(`genrank-next-check-2026-12-28.ics`, `DTSTART:20261228T000000Z`, `DTEND:20261228T003000Z`, `TRIGGER:-PT30M`, `SUMMARY:…송가인 (트로트)`)·행 확장 시 액션 마운트·행 상세 내용·공유 페이지·OG 응답 200 `image/png` · 모바일 390×844 **가로 오버플로 0** · 대조 카드 2장이 844px 안(거품 끝 500px·보석 끝 790px) · 상태 바 높이 34px · 탭 44px · 모바일 제목 복사·저장·행 확장·탭 전환·빈 UI·404
  - 저장소 전체 `GENRANK_API_KEY`/`grk_` 미노출 grep 확인 · 홈 HTML에 키 없음
  - 배포 후 `curl https://genrank-geo-rx.vercel.app/`로 `og:image` · `genrank.com/ko-kr/e/` 링크 10+ · `/api/bubble` · `/api/og?layout=bubble` 200 PNG 재확인(아래 「배포 검증」).
- 스냅샷 생성 스크립트(연구 폴더, 저장소 밖): `projects/genrank-geo-rx-research/bubble-probe/build-snapshot.mjs`(GenRank rankings+overview+models, Wikimedia daily) · `refresh-wiki.mjs`(30일 창 재수집). 원본 `src/data/bubble-snapshot.json` 418KB — 서버에서만 읽고 클라이언트로 내려보내지 않습니다.

## v10에서 걷어낸 것 · v10.1에서 더한 것
- **걷어냄**: 첫 화면의 ‘AI 인용 블라인드 퀴즈’·‘브랜드 진단 폼’·‘1문장 패치’·‘URL 크롤’·‘실측 역설 탐지기’·‘친구 도전장(/play)’과 그 API(`/api/genrank/*`)·라우트(`/b`, `/q`, `/play`, `/design`). 소스의 옛 컴포넌트·라이브러리 파일은 Git 기록으로만 남기고 화면·라우트에서 제거했습니다(과거 주소는 `next.config.ts`에서 리다이렉트).
- **남김(SEO 호환)**: `/c/{업종}` → `/?c={업종}`(이전 예시 업종 5개는 `/`로 307), `/b/*`·`/q/*`·`/play/*`·`/design` → `/` 307.
- **새로 만든 파일**: `src/lib/bubble.ts`(데이터·캐시·폴백·괴리 계산) · `src/lib/bubble-format.ts` · `src/components/bubble/{BubbleBoardView,RowDetail,Sparkline,CopyLinkButton}.tsx` · `src/app/api/bubble/route.ts` · `src/app/bubble/[category]/[entity]/page.tsx` · `src/data/bubble-snapshot.json` · `src/app/api/og/route.tsx`(`layout=bubble` 추가) · `public/og-v10.png`.
- **v10.1에서 더한 파일**: `src/lib/watch.ts`(추적함 localStorage·제목 3안·.ics 생성) · `src/components/bubble/RowActions.tsx`(바로 할 일 3버튼) · `src/components/bubble/RevisitBar.tsx`(상단 상태 바·추적 목록·새 주차 배지) · `src/lib/week.ts`의 `nextMeasurementWeek`·`kstTodayYmd`·`dDayLabel` · `src/app/globals.css`의 `.genrank-mini`/`.genrank-cat`.

## 데이터 사용 원칙
- Wikimedia 조회수는 **사람들의 관심을 보여 주는 대리 지표**(한국어 위키백과 문서 읽기)이며 실제 검색량과 다릅니다. 위키 문서가 없거나 동음이의로 특정할 수 없는 항목은 집계에서 제외합니다. 대중 순위는 표에 실린 위키 문서 연결 항목들 사이의 순위(전체 브랜드 순위가 아님)라고 화면에 명시합니다.
- GenRank.com 데이터·화면 출처 표기. API 키는 서버 환경변수에만 두며 클라이언트 번들·HTML·README에 노출하지 않습니다.
