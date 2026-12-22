# AI 거품 판독기 — 발행 전 10초 팩트 영수증 (v11 · 실측 저울 + 판정 영수증)

> **한 줄 정의**: AI 6곳 추천 순위(GenRank.com)를 한국어 위키백과 최근 30일 실제 조회수와 한 대의 **실측 저울**에 올려 어느 쪽이 얼마나 무거운지 기울여 보여 주고, **거품 경보 / 과소평가 보석** 판정 영수증과 복붙용 기사 팩트체크 리드문·제목 3안·다음 주 점검 일정을 주는 서비스.
> **누가·언제**: 주 1회 콘텐츠 캘린더를 짜는 1인 마케터·에디터가 월요일 오전 9시, 기사를 발행하기 전 “AI가 1위라고 미는 게 정말 사람들도 찾는 걸까?”를 10초 만에 확인할 때 엽니다.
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
| 동적 OG (`/api/og`) | 항목 카드 `layout=bubble`(103장) · 업종 카드 `layout=category`(8개) | `GET /api/og?layout=bubble|category&…` (1200×630 PNG) |

## 실제 화면 — 데스크톱 1440×900 · 모바일 390×844 실캡처 (`docs/screenshots/` = `public/screenshots/`, 공개 URL `https://genrank-geo-rx.vercel.app/screenshots/v11-*.png`)
| 데스크톱 첫 화면 — 오늘의 뉴스감 1위 + 실측 저울 + 발행 전 판정 영수증 | 모바일 첫 화면 390×844 — 뉴스감 1위 + 실측 저울(기울어진 접시) |
| --- | --- |
| ![v11 데스크톱 첫 화면](docs/screenshots/v11-desktop-first.png) | ![v11 모바일 첫 화면](docs/screenshots/v11-mobile-first.png) |

| 모바일 판정 영수증 — 도장·항목·뉴스 환산·바로 할 일 4버튼 | 모바일 항목 교체 — 이미자(−12계단) '과소평가 보석'으로 저울 반대 기울기 |
| --- | --- |
| ![v11 모바일 판정 영수증](docs/screenshots/v11-mobile-receipt.png) | ![v11 모바일 보석 판정](docs/screenshots/v11-mobile-chip.png) |

| 데스크톱 저울 반전 — 이미자 선택(과소평가 보석, −12계단) | 제목 3안 펼침 + 클립보드 복사 |
| --- | --- |
| ![v11 데스크톱 보석 상태](docs/screenshots/v11-desktop-gem.png) | ![v11 제목 3안](docs/screenshots/v11-desktop-titles.png) |

| 팩트체크 리드문 복사(과소평가 보석) | 접힌 원문 출처 인덱스(1:1 괴리 순위표) + 행 상세 |
| --- | --- |
| ![v11 팩트체크 리드문](docs/screenshots/v11-desktop-lead.png) | ![v11 출처 인덱스](docs/screenshots/v11-desktop-drawer.png) |

| 전 업종 자동 발견 — AI 1위=조회수 1위 0/8 업종 표 | K-Pop 탭 전환 — 스트레이 키즈(+9) 기본 판정 |
| --- | --- |
| ![v11 전 업종 총결산](docs/screenshots/v11-desktop-cross.png) | ![v11 K-Pop](docs/screenshots/v11-desktop-kpop.png) |

| 항목 공유 카드 `/bubble/{업종}/{항목}` + 동적 OG | 모바일 행 상세(지연 마운트) · 모바일 K-Pop(리센느) · 모바일 전 업종 |
| --- | --- |
| ![v11 공유 카드](docs/screenshots/v11-desktop-share.png) | ![v11 모바일 행 상세](docs/screenshots/v11-mobile-expanded.png) · ![v11 모바일 K-Pop](docs/screenshots/v11-mobile-kpop.png) · ![v11 모바일 전 업종](docs/screenshots/v11-mobile-cross.png) |

- 저장소 전체 캡처 20장: `v11-desktop-{first,gem,lead,titles,drawer,cross,kpop,share}.png` · `v11-mobile-{first,receipt,chip,expanded,cross,kpop,share,empty,notfound}.png` · **실배포 라이브 캡처** `v11-live-desktop.png` · `v11-live-desktop-gem.png` · `v11-live-mobile.png` (`downloads/genrank-v11-live-desktop.png` · `downloads/genrank-v11-live-mobile.png`와 동일).
- 디자인: 종이 `#f2eee4` · 잉크 `#1c1917` · 카드 `#fbf9f3` · **적/청 한 쌍만**(거품 `#b3261e`, 보석 `#1d4ed8`) · 제목 세리프 · 수치 모노스페이스 · 그라데이션·이모지 장식 없음. v11의 주인공은 **저울 SVG(스프링 이징으로 기울어짐) + 영수증(판정 도장 `.stamp`)**.

## v11에서 바뀐 것 (2026-12-23) — 독창성 2.8 → 전면 개편
v10.1 심사평의 핵심 지적은 *“핵심이 AI 순위와 위키 조회 순위를 나란히 놓고 격차 막대로 보여 주는 순위표라 흔한 형식에 든다”*, *“뉴스가 될 만큼 놀라운 발견으로는 보이지 않는다”*, *“모바일 화면을 확인할 자료가 부족하다”* 였습니다. 그래서 **첫 화면의 주역을 순위표에서 ‘실측 저울 + 판정 영수증’으로 교체**했습니다.

1. **실측 저울(Balance Scale SVG) + 발행 전 판정 영수증** — 한쪽 접시에 *AI 6곳 추천 무게*, 다른 쪽 접시에 *사람들(한국어 위키 30일 실제 조회수) 무게*를 올립니다. 기울기 = 격차(대중 순위 − AI 순위) × 1.35°(최대 ±16°), 접시는 수평을 유지한 채 스프링 이징(`cubic-bezier(.34,1.56,.64,1)`)으로 출렁입니다. 영수증에는 **도장(거품 경보 / 과소평가 보석 / 균형 / 집계 제외)**, 항목별 실측값(점선 리더), **뉴스 환산 한 줄**, 원문 링크, 그리고 **바로 할 일 4버튼**이 붙습니다.
   - **항목 직접 고르기**: 업종 안 모든 항목 칩(14개)을 눌러 저울에 올리면 저울·영수증·뉴스 환산·리드문이 즉시 다시 계산됩니다. 주소도 `/?c={업종}&e={항목}#scale`로 동기화되어 새로고침·공유해도 그 항목이 유지됩니다.
   - 기울기 실측 예: 송가인(+12계단, `data-tilt="16.0"`, AI 접시가 아래) → 이미자 클릭(−12계단, `data-tilt="-16.0"`, 사람들 접시가 아래).
2. **‘오늘의 뉴스감 1위’ — 전 업종 8개·112개 항목 자동 계산** — 선정 규칙을 코드로 고정: 업종마다 *AI 1위 항목의 30일 위키 조회수*와 *그 업종 조회수 1위*의 절대 차(회)가 가장 큰 업종. 이번 주 결과는 **리센느** — 30일 **13,612회**로 전 업종 1위인데 AI 6곳은 K-Pop **11위**로 꼽았습니다(같은 분야 AI 1위 방탄소년단 2,658회의 **5.1배**, 격차 −10계단). 8개 업종을 스냅샷에서 계산하며, 특정 항목을 하드코딩하지 않습니다.
3. **뉴스 환산 한 줄** — 영수증마다 “AI 1위인데 실제 조회수는 같은 분야 위키 1위 이찬원(7,052회)의 **1/4.8**(1,483회) · 전 업종 위키 연결 103개 중 조회수 34위”처럼 배수·전 업종 순위를 실측 응답으로 서버 계산합니다. 보석은 “AI 1위 송가인(1,483회)의 **4.7배**(6,919회) · 전 업종 3위”로 뒤집힙니다.
4. **자동 계산 발견 4종(전 업종 총결산)** — ① **AI 1위 = 위키 조회수 1위인 업종 0/8** (8개 업종 표: AI 1위 조회수 vs 사람들 1위 조회수·AI 순위·배수) ② 최대 격차 배수 **6.3배**(암호화폐: 이더리움 244회 vs 비트코인 1,538회) ③ 가장 큰 AI 거품 **+12계단**(송가인) ④ 가장 큰 보석 **−12계단**(이미자) + 기존 거품/보석 TOP 3.
5. **복붙용 기사 팩트체크 리드문(새 바로 할 일)** — 실측 숫자로 서버가 문장을 만들고 원클릭 복사합니다. 예(송가인): “AI 6곳 추천 순위(GenRank 2026-52주)는 송가인을 트로트 1위로 꼽았다. 그러나 한국어 위키백과 최근 30일(2026-11-21~2026-12-20) 실제 조회수는 1,483회로, 같은 분야 위키 조회수 1위 이찬원이 7,052회, 송가인보다 4.8배 많다(즉 송가인은 그 1/4.8 수준). 위키 문서가 연결된 트로트 14개 항목 중 대중 순위로는 13위 — AI 순위와 12계단 차이다. 전 업종 위키 연결 103개 항목 중 조회수 34위다. 출처: GenRank.com API v2(2026-52주 한국어 주간 인덱스) · Wikimedia Pageviews API(ko.wikipedia, 봇 제외 user)”
   기존 **제목 3안 복사 · 주목 저장(localStorage `bubble-watch-v1`) · 다음 주 점검 `.ics`(2026-12-28 09:00 KST, `TRIGGER:-PT30M`)** 그대로 유지.
6. **업종별 동적 metadata + 동적 `og:image`** — `/?c={업종}` 8개 주소마다 실측값으로 만든 `title`·`description`·`canonical`·`og:image`(`/api/og?layout=category`, 1200×630)를 생성합니다. 예: `/?c=content-music-kpop` → “K-Pop — AI 1위 방탄소년단 vs 사람들 1위 리센느 (5.1배) | AI 거품 판독기 2026-52주”, OG는 “AI 1위 방탄소년단 2,658회 vs 사람들 1위 리센느 13,612회 · 5.1배”. 항목 103장 `/bubble/{업종}/{항목}`의 `generateMetadata` + `/api/og?layout=bubble`은 그대로 유지.
7. **순위표는 삭제하지 않고 ‘원문 출처 인덱스’ 접힌 서랍으로** — 14행 요약(SSR)에 `https://www.genrank.com/ko-kr/e/{slug}` 링크 14개 + 카테고리 링크는 첫 HTML 그대로 유지(GenRank 연결 10.0 보존). 행 상세(30일 스파크라인·AI 6채널 언급·실측 질문·출처 2종·바로 할 일)는 `<details>`를 실제로 열 때만 렌더하는 지연 마운트로 바꿔, 홈 HTML이 390KB → **282KB(로컬)** 로 줄었습니다.
8. **모바일 실캡처** — `390×844` 첫 화면(뉴스감 1위 + 실측 저울), 판정 영수증, 항목 교체, 행 상세, 전 업종, K-Pop, 공유 카드, 빈 결과/404를 `public/screenshots/v11-mobile-*.png`로 배포하고 이 README 최상단과 작품 설명에 링크했습니다.

## 첫 화면에서 바로 보이는 것 (10초 판정 영수증)
1. **헤더** “AI 거품 판독기 · 발행 전 10초 팩트 영수증” + **재방문 상태 바**(`2026-52주 · 매주 일요일 AI 갱신 · 위키 30일(11.21~12.20) · 추적 저장 N건 · 다음 측정 D-N(12.28)`). 새 주차가 감지되면 주황 배지.
2. **H1 “기사 발행 전 10초, AI가 미는 1위의 사람들 무게를 답니다”** + 누가·언제 부제(“월요일 오전 콘텐츠 기획 전, 1인 마케터·에디터가 AI 6곳 추천을 한국어 위키 30일 실제 조회수와 실측 저울에 달아 거품 경보와 과소평가 보석을 판정합니다.”).
3. **오늘의 뉴스감 1위**(전 업종 자동 계산) — 한 줄 헤드라인 + 서브라인 + `이 항목 저울에 올려 판독 →`(`/?c=content-music-kpop&e=리센느#scale`) + GenRank·위키 원문 링크.
4. **업종 탭 8개**(트로트·K-Pop·K-드라마·한국 영화·산·등산로·암호화폐·기업·회사·순문학, 44px 터치, `/?c={key}`) → **실측 저울 + 발행 전 판정 영수증**(데스크톱은 좌우 2단, 모바일은 세로).
   - 기본 선택: 그 업종의 가장 큰 거품(트로트 → 송가인 +12계단).
   - 영수증 항목: AI 6곳 추천 순위(GenRank 2026-52주) · 한국어 위키 30일 조회수(기간 명시) · 일평균 · 대중 순위(위키 연결 N개 중) · 격차 · 뉴스 환산 · 원문 링크 2종 · 바로 할 일 4버튼.
5. **원문 출처 인덱스 · 1:1 괴리 순위표**(접힌 서랍, SSR DOM 유지) — 펼치면 14행 전체, 행을 누르면 30일 추이·AI 6채널 언급·질문 요약·출처·바로 할 일.
6. **이번 주 전 업종 총결산** — 자동 계산 발견 4 + 거품/보석 TOP 3.
7. **푸터** — 데이터 출처·API 경로·실시간/스냅샷 상태·집계 제외 원칙.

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

## 화면 메타데이터(`generateMetadata`) 경로
| 주소 | `generateMetadata` 위치 | 실측 title / canonical / `og:image` |
| --- | --- | --- |
| `/` (기본 트로트) | `src/app/page.tsx` `generateMetadata({ searchParams })` (c 없음) + `src/app/layout.tsx` | `AI 거품 판독기 — 발행 전 10초 팩트 영수증 | GenRank 2027` · canonical `/` · `og:image = https://genrank-geo-rx.vercel.app/og-v11.png` (1200×630 절대 URL) · `twitter:image` 동일 |
| `/?c={업종}` 8개 업종 주소 | `src/app/page.tsx` `generateMetadata({ searchParams })` | 예(`content-music-kpop`): `K-Pop — AI 1위 방탄소년단 vs 사람들 1위 리센느 (5.1배) | AI 거품 판독기 2026-52주` · description에 AI 1위 2,658회·사람들 1위 13,612회·−10계단 실측값 · canonical `/?c=content-music-kpop` · `og:image = https://genrank-geo-rx.vercel.app/api/og?layout=category&cat=K-Pop&…`(동적 1200×630 PNG) |
| `/bubble/{업종}/{항목}` 공유 결과 카드 (위키 연결 103개 정적 생성) | `src/app/bubble/[category]/[entity]/page.tsx` `generateMetadata` | 예: `송가인 — AI 1위 vs 대중 13위 (+12계단) | AI 거품 판독기` · canonical `/bubble/content-music-trot/송가인` · `og:image = /api/og?layout=bubble&cat=트로트&entity=송가인&ai=1&pub=13&views=1483&gap=12&week=2026-52주&from=2026-11-21&to=2026-12-20` |
| `/api/og` 동적 OG | `src/app/api/og/route.tsx` | `layout=bubble` 항목 카드(103장) · **`layout=category` 업종 카드(8개)** · 기본 범용 레이아웃 |
| `/sitemap.xml` | `src/app/sitemap.ts` | 홈 + 8개 업종 `?c=` + 공유 카드 103개 |
| 과거 주소 `/c/{업종}` | `next.config.ts` redirects | 이전 예시 업종 5개 → `/`, 그 외 `/c/{업종}` → `/?c={업종}` (307). `/b/*`·`/q/*`·`/play/*`·`/design` → `/` |

## 서버 라우트
| 라우트 | 하는 일 |
| --- | --- |
| `GET /api/bubble?category={key}` | 판독 보드 JSON — 실시간 GenRank 순위(15분 캐시) + Wikimedia 30일 조회수(6시간 캐시, 실패 항목 스냅샷 폴백). 없는 업종은 404 `{ ok:false, code:"UNKNOWN_CATEGORY" }` |
| `GET /api/bubble?summary=1` | 전 업종 총결산(거품/보석 TOP 3) JSON |
| `GET /api/og?layout=bubble&…` | 항목 동적 공유 카드 PNG(1200×630) |
| `GET /api/og?layout=category&…` | **v11: 업종 동적 OG PNG**(AI 1위 vs 사람들 1위 · 배수 · 격차) |
| `GET /` (`?c={업종}&e={항목}`) | 서버 컴포넌트에서 `getBubbleBoard()` · `getHeadlineNews()` · `buildReceiptBoardData()` 실행 (같은 캐시·폴백 공유). `e`는 저울에 올릴 항목 사전 선택 |

## 검증 (v11, 2026-12-23)
- `npx tsc --noEmit` ✓ · `npm run lint` ✓ · `npm run build` ✓ (**정적 120페이지**)
- `node projects/genrank-geo-rx-research/verify11.mjs` — **57/57 ✓**: 홈 200 · 홈 HTML **282,070바이트(< 400KB)** · H1·부제 · `og:image`/`twitter:image` 절대 URL(`og-v11.png` 1200×630) · 첫 HTML `genrank.com/ko-kr/e/` 태그 16개(고유 15, 그중 14행 요약 모두 링크) · 카테고리 링크 · 상태 바 · 뉴스감 1위 헤드라인/서브라인/0-of-8 · 저울 `data-tilt="16.0"` · 영수증(송가인·거품 경보·1,483회·13위·+12계단·뉴스 환산 1/4.8·전 업종 34위) · 바로 할 일 4버튼 · 칩 14개 · 접힌 출처 인덱스(14행 SSR 유지, 상세는 첫 HTML에 없음) · 자동 계산 발견 ①~④ · 거품/보석 TOP 3 · API 키 미노출 · `/?c=content-music-kpop` 기본 판정(스트레이 키즈 +9계단) + **업종 동적 title·description·canonical·og:image(`layout=category`)** · `?e=리센느` 사전 선택(과소평가 보석 −10계단 13,612회) · 없는 업종 빈 UI · `/api/bubble` 200/404/요약 · `/api/og` bubble·category 200 `image/png` · `/og-v11.png` 200 · 공유 페이지 200·OG·미리보기 · `/c/…` 307 · sitemap/robots 200
- `node projects/genrank-geo-rx-research/e2e11.mjs` — Playwright **89/89 ✓**, 콘솔 에러 0(없는 항목 404 자원 제외):
  - 데스크톱 1440×900: 첫 화면에 저울·영수증·바로 할 일 버튼까지(`receipt-actions` 끝 y=892 ≤ 900) · 저울 빔 `rotate(-16deg)`·AI 접시 아래 · **칩 클릭 이미자 → 영수증·뉴스 환산(4.7배·전 업종 3위)·저울 반전(`data-tilt="-16.0"`)·주소 `?e=` 동기화** · 리드문 복사(클립보드 일치) · 제목 3안(`AI는 1위라는데 실제 조회수는 1,483회? 송가인·이미자 데이터 비교`)·복사·모두 복사 · 주목 저장(0→1, 새로고침 유지, 패널, 새 주차 배지, localStorage `bubble-watch-v1`) · `.ics`(`genrank-next-check-2026-12-28.ics`, `DTSTART:20261228T000000Z`, `TRIGGER:-PT30M`) · 접힌 서랍 열기 → 14행·GenRank 링크 → 행 상세 지연 마운트(스파크라인·6채널·질문·출처·행 액션) · 전 업종 총결산(0/8 표 8행·발견 ②③④·TOP 3) · K-Pop 탭 전환(스트레이 키즈 +9계단, `data-tilt="12.2"`, 동적 title/OG) → 리센느(과소평가 보석 −10계단 13,612회·전 업종 1위) · `?e=리센느` · 공유 카드 `+12계단`·`layout=bubble` OG · 없는 업종 UI
  - 모바일 390×844: **가로 오버플로 0**(모든 단계) · 뉴스감 1위 349px 안 · 저울 y=511(가시) · 탭·칩 44px · 영수증·항목 교체(터치)·리드문 복사·행 펼침·전 업종·K-Pop·공유 카드·빈 결과/404 캡처
- 저장소 전체 `GENRANK_API_KEY`/`grk_` 미노출 grep 확인 · 홈 HTML에 키 없음 · 스냅샷 JSON은 서버에서만 읽음.
- 배포 후 라이브 검증(아래 「배포 검증」): `curl https://genrank-geo-rx.vercel.app/`로 `og:image`(og-v11.png) · `genrank.com/ko-kr/e/` 링크 14+ · `?c=` 동적 meta · `/api/og?layout=category` 200 PNG · `/og-v11.png` 200 · `/screenshots/v11-*.png` 200 확인.

## v11에서 새로 만들거나 바꾼 파일
- **새 파일**: `src/components/bubble/BalanceScale.tsx`(실측 저울 SVG, 스프링 이징) · `src/components/bubble/ScaleReceipt.tsx`(인터랙티브 영수증·칩·바로 할 일 4버튼) · `src/components/bubble/DetailActions.tsx`(행 상세 액션 지연 마운트) · `public/og-v11.png` · `public/screenshots/v11-*.png` · `docs/screenshots/v11-*.png`
- **바꾼 파일**: `src/lib/bubble.ts`(`getHeadlineNews()`·`buildReceiptBoardData()`·`buildLeadText()`·`GLOBAL_VIEWS`·`categoryOgPath()`·`getSnapshotCategoryFact()`) · `src/lib/bubble-format.ts`(`ratioKo`) · `src/components/bubble/BubbleBoardView.tsx`(뉴스감 1위·실측 저울 영수증·접힌 출처 인덱스·전 업종 총결산) · `src/components/bubble/RowDetail.tsx`(열 때만 렌더하는 클라이언트 컴포넌트로 전환) · `src/app/page.tsx`(`generateMetadata` 업종 동적 메타 + `e` 파라미터) · `src/app/layout.tsx` · `src/app/api/og/route.tsx`(`layout=category`) · `src/app/globals.css`(`.stamp` 판정 도장) · `README.md`

## 데이터 사용 원칙
- Wikimedia 조회수는 **사람들의 관심을 보여 주는 대리 지표**(한국어 위키백과 문서 읽기)이며 실제 검색량과 다릅니다. 위키 문서가 없거나 동음이의로 특정할 수 없는 항목은 집계에서 제외합니다. 대중 순위는 그 업종 표에 실린 위키 문서 연결 항목들 사이의 순위(전체 브랜드 순위가 아님)라고 화면에 명시합니다.
- **뉴스 환산·오늘의 뉴스감 1위·자동 계산 발견·리드문은 모두 실측 응답으로 서버에서 계산**하며, 특정 항목을 하드코딩하지 않습니다. 전 업종(8개·112항목) 횡단 계산은 같은 날 실측 스냅샷(`src/data/bubble-snapshot.json`, 생성 시각·기간 명시) 기준이고, 현재 업종의 저울·영수증은 실시간 GenRank API v2 + Wikimedia Pageviews API(실패 시 스냅샷 폴백, 화면에 상태 표시)입니다.
- GenRank.com 데이터·화면 출처 표기. API 키는 서버 환경변수에만 두며 클라이언트 번들·HTML·README에 노출하지 않습니다.
