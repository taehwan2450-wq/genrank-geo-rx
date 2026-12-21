# GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장 (v9)

> **GenRank 공모전 개발 트랙 출품작 · 참가번호 0197** — 첫 화면에서 바로 노는 **일일 AI 인용 블라인드 문장 게임**과 **2026-52주 실측 역설 탐지기**.
> **v9 핵심 업그레이드(2026-12-22)**: ① 퀴즈에 답하면 **내 결과 카드**(AI 인용 감별 점수 N/M · 3지선다 무작위 추측 대비 상위 % · 정답률)가 열리고, **친구에게 보낼 고정 도전장 주소**(`/play/{업종}/{질문 슬러그}` — 질문별 `generateMetadata` + 동적 OG PNG)를 복사·공유합니다. ② 첫 화면 최상단에 **상태 바**(이번 주 2026-52주 새 문제 8개 · 연속 정답·최고 기록 · 저장한 진단 N건 · 지난주 대비 ▲7 ▼3)를 상시 노출하고, **새 측정 주차 배지**와 "다시 채점" 버튼으로 다시 찾아올 이유를 만듭니다. ③ `390×844` 모바일을 에디토리얼 잡지 수준으로 다시 맞췄습니다(상태 바 52px · 퀴즈 카드 top 346px · 보기 3개 끝 837px < 844px · 업종 탭·버튼 최소 44px · 가로 오버플로 0). ④ 역설·퀴즈에 **실제 지도 검색**(네이버지도·카카오맵·구글 지도 — GenRank 실측 응답의 장소·브랜드 이름만 검색어로 사용, 좌표 하드코딩 없음)과 **캘린더(.ics) 연동**(다음 측정 주차 2026-53주 · 2026-12-28 09:00 KST 재측정 일정)을 붙였습니다. ⑤ 첫 화면 카피를 "일일 블라인드 AI 문장 게임 & 도전장"으로 재정렬하고, 데이터 옆 GenRank 링크 텍스트에 실제 목적지(`genrank.com/ko-kr/…`)를 표시합니다.
> 데이터 출처: **GenRank.com** (https://www.genrank.com) · 측정 주차 **2026-52주 (2026-12-21 기준, API week_start 2026-12-20)** · 배포 https://genrank-geo-rx.vercel.app · GitHub https://github.com/taehwan2450-wq/genrank-geo-rx · 시연 영상 https://youtu.be/eWOXFRg4V-Y

## 실제 화면 — 모바일 390×844 실캡처 3종 · 데스크톱 1280×900 실캡처 2종 (Playwright, 저장소에 원본 포함)

| 모바일 첫 화면 390×844 — 상태 바 + 오늘의 문장 게임 | 모바일 결과 카드 — 점수·상위 %·도전장 링크 | 모바일 새 측정 주차 배지 — 다시 채점 |
| --- | --- | --- |
| ![v9 모바일 첫 화면](docs/screenshots/v9-mobile-first.png) | ![v9 모바일 결과 카드](docs/screenshots/v9-mobile-share.png) | ![v9 모바일 새 측정 주차 배지](docs/screenshots/v9-mobile-newwweek.png) |

| 데스크톱 첫 화면 1280×900 | 데스크톱 결과 카드 + 친구에게 도전장 보내기 |
| --- | --- |
| ![v9 데스크톱 첫 화면](docs/screenshots/v9-desktop-first.png) | ![v9 데스크톱 결과 카드](docs/screenshots/v9-desktop-share.png) |

| 모바일 정답 공개 | 모바일 역설 탐지기(지도·.ics) | 모바일 도전장 `/play/…` | 모바일 오류 상태 | 모바일 빈 결과 |
| --- | --- | --- | --- | --- |
| ![v9 모바일 정답 공개](docs/screenshots/v9-mobile-reveal.png) | ![v9 모바일 역설 탐지기](docs/screenshots/v9-mobile-anomaly.png) | ![v9 모바일 도전장](docs/screenshots/v9-mobile-challenge.png) | ![v9 모바일 오류 상태](docs/screenshots/v9-mobile-play-error.png) | ![v9 모바일 빈 결과](docs/screenshots/v9-mobile-empty.png) |

- 원본(`docs/screenshots/` = `public/screenshots/`): v9 신규 14장 — `v9-desktop-first.png` · `v9-desktop-share.png` · `v9-desktop-anomalies.png` · `v9-desktop-challenge.png` · `v9-desktop-challenge-lab.png` · `v9-mobile-first.png` · `v9-mobile-reveal.png` · `v9-mobile-share.png` · `v9-mobile-anomaly.png` · `v9-mobile-challenge.png` · `v9-mobile-challenge-share.png` · `v9-mobile-newwweek.png` · `v9-mobile-play-error.png` · `v9-mobile-empty.png` (`home.png`·`mobile-home.png`도 v9 첫 화면으로 교체). `/design` 페이지에 모바일 실측 치수 표와 v9 갤러리를 그대로 게시합니다.
- **디자인 명세(텍스트)**: 종이 `#f2eee4` · 먹색 `#1c1917` · 주황 한 점 `#c2410c` · 카드 `#fbf9f3`(그림자 없음 · 1px 잉크 테두리) · 제목 세리프(Noto Serif KR·Nanum Myeongjo) · 본문 산세리프(Pretendard 계열) · 수치/코드 모노스페이스 · 모서리 0.75rem(`sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280). 그라데이션·이모지 아이콘·그림자 없음.
- **v9 실측(E2E, `e2e6_out.json`)**: 모바일 390×844 — 상태 바 **358×52px·top 61px** · H1 28.8px(2줄) · 퀴즈 카드 **top 346px** · 질문 21px · 보기 버튼 **90·90·113px(최소 52px, 14px 글자)** · 보기 3개 끝 **837px < 844px**(스크롤 없이 전체 선택) · 업종 탭 44px × 4개 · 다음 문제/1문장 패치 도전 44px · 결과 카드 버튼 3개 44px · 재측정 `.ics` 버튼 44px · 가로 오버플로 `scrollWidth - innerWidth = 0`(홈·정답 공개·결과 카드·역설·도전장·빈 결과·오류 상태 전부). 데스크톱 1280×900 — 카드 top 371px · 보기 52px · 보기 3개 끝 689px.
- **홈 HTML 394,634바이트**(< 자사 URL 크롤 400KB 상한, v9 로컬 빌드 실측) — 상태 바·지도·.ics가 늘어난 만큼 실험실에 넘기는 진단 페이로드에서 화면이 안 읽는 필드(`rankings.rows`·`competitor.sources/coMentions/strongQuestions`·대상 질문 외 채널 기록)를 덜어내 예산을 지켰습니다. 초기 SSR에는 퀴즈 카드 1개(발췌 100자)와 치과 역설 3종을 싣고, 하이드레이션 직후·업종 전환 시 `GET /api/genrank/play`가 전체 카드(업종당 8개)로 채웁니다.

## 로컬 실행 방법 — git clone → npm install → GENRANK_API_KEY → npm run dev
```bash
git clone https://github.com/taehwan2450-wq/genrank-geo-rx.git && cd genrank-geo-rx
npm install
echo "GENRANK_API_KEY=grk_..." > .env.local   # API 키 발급: https://www.genrank.com/api-key
npm run dev                                   # http://localhost:3000 (Node.js 20.9+)
```

## 서버 API 경로
| 서버 라우트 | 호출하는 GenRank API v2 엔드포인트 | 역할 |
| --- | --- | --- |
| **`GET /api/genrank/play?category=…`** (v8, v9 확장) | 예시 4개 업종: 저장된 스냅샷(`questions/{slug}/results` 요약 320자 발췌 — 활성 질문 전체) · 그 외 업종: 실시간 `GET /categories/{key}/rankings` · `/matrix` · `/citations` · `/graph` · `/questions` · `GET /entities/search` · `GET /entities/{id}/overview` · `GET /questions/{slug}/results`(+10분 캐시) | **블라인드 퀴즈 카드**(정답=실제 AI 답변 발췌, 오답=다른 질문 실제 발췌+미인용 홍보 문장, v9 `leadEntity`=답변이 언급한 1순위 장소·브랜드) + **실측 역설 3종**(무주공산·공식 사이트 실종·채널 불일치, 분자/분모·측정 주차·GenRank 원문 링크, v9 `place`=지도 검색용 브랜드) + `nextWeek`(다음 측정 주차 2026-53주·기준일 2026-12-28) |
| **`GET /play/{업종 key}/{질문 슬러그}`** (v9 신규 정적 26페이지) | `buildPlayData`(스냅샷/실시간) | **친구가 보낸 도전장 페이지** — 같은 질문·같은 보기·같은 정답의 3지선다, 답하면 결과 카드·도전장 링크·`.ics`·지도 링크. 질문별 `generateMetadata`·동적 OG·canonical |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` · `GET /entities/{1위·2위 slug}/overview` · `GET /questions/{slug}/results`(스냅샷 요약 5개 질문 × 6답변) | 초안 100점 채점 → 누락 질문 갭 → 경쟁사 인용 역설계 · 채널별 인용 유형 · 실제 AI 답변 요약 → JSON-LD·원고 패치 → 전/후 시뮬레이션 (+`url`이 있으면 실제 URL 크롤 검사 13항목·GenRank 교차 facts) |
| `GET/POST /api/genrank/audit` | 같은 GenRank 응답 + URL 크롤 | 내 홈페이지 URL만 단독 크롤 검사 × GenRank 교차 진단 |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` | 업종 목록·검색 서버 캐시 |
| `GET /api/genrank/diagnose?category=…&brand=…` | rankings · matrix · citations · graph · questions · entities/search · entities/overview | 경쟁 참고 진단 JSON |
| `GET /api/genrank/freshness` | 서버 캐시 상태·관측 최신 `week_start` | 새 측정 주차 감지·재방문 배지 비교 |
| `GET /api/og?title=…` | 없음(로컬 폰트 서브셋 `public/fonts/noto-{sans,serif}-kr-og.ttf`) | 페이지·결과 카드별 동적 OG 이미지 1200×630 PNG |

## 이번 v9 업그레이드 — 재방문·공유 카드·모바일 완성도 (2026-12-22)

v8.1 심사에서 가장 많이 깎인 조건 5개를 정조준했습니다: ① 독창성 "남에게 알리고 싶을 만큼 새롭다(+4.2)" ② 디자인 "휴대폰에서도 완성도(+4.2)" ③ 사용자와 문제 "다시 찾아올 이유(+3.3)" ④ 독창성 "흔한 형식 아님(+2.5)" ⑤ 데이터의 새 쓰임 "다른 데이터·기능 엮기(+2.5)".

### ① 결과 카드 & 친구 도전장 — 「같은 링크 = 같은 문제·같은 결과」 (`src/lib/share.ts`, `ShareResultCard.tsx`, `challenge.ts`, `ChallengePlay.tsx`, `src/app/play/[key]/[slug]/page.tsx`)
- **정답을 고르면 결과 카드가 열립니다**: AI 인용 감별 점수 **N/M** · 3지선다 무작위 추측 대비 **상위 X%** · 정답률 · 질문 · 고정 도전장 주소. “상위 X%”는 지어낸 순위가 아니라 3지선다 무작위 추측(정답 확률 1/3) 기준 **이항분포 꼬리확률 P(X≥k)** 로 계산합니다(예: 1/1 → 33.3% → 상위 33%, 3/4 → 40.7%).
- **도전장 링크 복사 / 공유하기(Web Share) / 결과 카드 이미지 열기** 3버튼. 결과 카드 PNG는 `/api/og?title=AI 인용 감별 도전장&badge=1/1 정답 · 상위 33%&sub=“질문”…&foot=데이터 출처: GenRank.com · 측정 주차 2026-52주`가 즉석에서 그리는 1200×630 PNG입니다.
- **고정 주소 `/play/{업종}/{질문 슬러그}`** — 예시 4개 업종의 모든 질문 22개를 빌드 타임 정적 생성(빌드 로그 `/play/[key]/[slug]` 26 paths, `sitemap.xml`에 22개 등록). 같은 질문에 채널별 카드가 여러 개면 `?c=N`으로 고르고, **보기 순서·정답은 실측 응답 해시로 결정**되므로 누구에게 보내도 같은 문제·같은 결과입니다. 도전장 페이지에서 바로 답하면 같은 결과 카드·지도 링크·”나도 오늘의 문제 풀기”로 이어집니다.
- **동적 메타데이터**: `/play/…` 질문마다 `generateMetadata`가 제목 `“{질문}” AI 인용 감별 도전장 — 3지선다 | GEO Patch Studio`·설명·canonical·`og:image`(`/api/og?…치과 · 3지선다 도전장…`)를 만들고, 실측 curl에서 전부 200 `image/png`였습니다(아래 표).

### ② 첫 화면 최상단 상태 바 & 새 측정 주차 배지 (`RevisitBar.tsx`)
- **상시 노출 4칸 상태 바**(`#revisit-bar`, 모바일 52px 한 줄): ㉠ 이번 주 2026-52주 **새 문제 8개** ㉡ **연속 정답·최고 기록** ㉢ **저장한 진단 N건** ㉣ **지난주 대비 ▲7 ▼3**(서버가 `previous_rank`로 계산한 Top 20 전주 비교, 툴팁에 전주 라벨·상세).
- 0건 첫 방문에도 깔끔하게: “**첫 도전 시작 →**”(퀴즈로 이동)·“0건 · 채점 →”(실험실로 이동). 문제를 풀면 즉시 “1회 · 최고 1회”로 바뀌고(커스텀 이벤트), 채점을 저장하면 “1건”으로 바뀝니다.
- **새 측정 주차가 들어오면**: 지난 방문 때 본 `week_start`를 `localStorage(geopatch:seen-week:v1)`에 두고 비교해, 더 새 주차가 관측되면 **주황 배지** “새 측정 주차 2026-52주 등장…”을 띄웁니다. 이전 주차(2026-51주)에 저장한 진단이 있으면 “**새 측정 주차 알림 — 2026-51주에 진단한 미소플러스치과를 새 주차(2026-52주)로 다시 채점**” 배너 + 원클릭 **다시 채점** 버튼(`#revisit-recheck`)을 첫 화면 최상단에 띄웁니다(E2E로 배지·재채점 동작 확인, `v9-mobile-newwweek.png`).

### ③ 모바일 390×844 에디토리얼 마감 — 실측으로 증명
- 상태 바 4칸 한 줄(52px) · H1 28.8px 2줄 · 퀴즈 카드 top **346px** · 질문 21px/1.25 · 보기 버튼 **최소 52px**(실측 90·90·113px, 글자 14px, A/B/C 24px 배지, gap 8px) · 보기 3개 끝 **837px < 844px** · 업종 탭 44px 가로 스크롤 · 다음 문제/1문장 패치 도전/결과 카드 버튼/`.ics` 버튼 모두 **44px 이상** · `active:translate-y-px` 눌림 피드백 · 가로 오버플로 0.
- 모바일에서 첫 화면을 가리던 잡텍스트를 정리했습니다: 히어로 출처 칩·업종 스냅샷 줄은 `sm` 이상에서만, 부제는 2줄, 질문 안내문도 2줄. 터치 영역은 줄이지 않고 여백만 조였습니다.
- `/design` 페이지에 **v9 모바일 실측 치수 표(12행)** 와 v9 실캡처 갤러리(데스크톱 4 · 모바일 6 · 상태 3장)를 넣었고, README 최상단에 모바일 3종+데스크톱 2종을 배치했습니다.

### ④ 데이터의 새 쓰임 — 지도 검색 & 캘린더(.ics) 연동 (`links.ts mapSearchLinks`, `PlayGround.tsx buildNextWeekIcs`)
- **퀴즈 정답 공개**: 정답 답변이 실제로 언급한 1순위 장소·브랜드(GenRank `responses[].entities[0]`, 예: “고범연엑스오치과교정과치과의원”)를 **네이버지도(map.naver.com/p/search/…) · 카카오맵(map.kakao.com/?q=…) · 구글 지도(google.com/maps/search/?api=1&query=…)** 검색 링크 3개로 엽니다. 링크 텍스트에 실제 호스트를 함께 표시하며, 좌표·주소를 지어내지 않습니다.
- **역설 카드 3종**: 각 역설의 주인공 브랜드(예: 서울대학교치과병원·사직어린이치과)마다 같은 지도 검색 링크 3개(“실용 액션”) — 홈 HTML에 지도 링크 9개.
- **캘린더(.ics)**: 역설 탐지기 상단 “**캘린더 연동** — 다음 측정 주차 **2026-53주 (2026-12-28 기준)**” 바의 버튼(`#anomaly-ics`)이 다음 주 월요일 09:00–09:30 KST 일정(30분 전 알림, 설명에 GenRank 업종 페이지 URL)을 담은 `.ics`를 내려줍니다(E2E 다운로드 `GenRank-다음측정-2026-53주-치과.ics` 검증: `DTSTART;TZID=Asia/Seoul:20261228T090000`·`VALARM`·`https://www.genrank.com/ko-kr/c/services-health-dental`).

### ⑤ 카피 재정렬 & GenRank 링크 목적지 표시
- 헤더 부제 “일일 AI 인용 문장 게임 & 도전장”, 히어로 칩 “2026-52주 실측 · 일일 AI 인용 문장 게임”, 부제 “월요일 아침 AI에 내 가게가 안 보여 답답한 소상공인·마케터가 30초 만에 푸는 일일 블라인드 AI 인용 문장 게임 — 풀면 결과 카드가 도전장이 됩니다.”, 퀴즈 머리띠 “오늘의 AI 인용 블라인드 문장 게임”. `title`/`description`/JSON-LD도 “일일 AI 인용 블라인드 문장 게임 & 도전장”으로 통일.
- 데이터 옆 GenRank 링크의 표시 텍스트를 경로(`/ko-kr/…`)에서 **목적지 전체(`genrank.com/ko-kr/q/…` · `genrank.com/ko-kr/w/2026-52/c/…` · `genrank.com/ko-kr/e/…`)** 로 바꿔, 링크를 보기만 해도 어디로 가는지 알 수 있습니다(홈 HTML에 `genrank.com/ko-kr/` 텍스트가 링크마다 표시).

### ⑥ 검색 노출 — `/play/` 포함 5종 라우트 메타 실측 (verify6)
| 주소 | `generateMetadata` 위치 | 실측 title (예시) | 실측 `og:image` |
| --- | --- | --- | --- |
| `/` | `src/app/page.tsx` | `GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장 \| GenRank` (desc 128자) | `/api/og?title=AI가 실제로 인용한 문장, 맞혀 보세요…` |
| `/c/services-health-dental` | `src/app/c/[key]/page.tsx` | `치과 AI 인용 패치 예시 — 미소플러스치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=치과 AI 인용 패치 — 미소플러스치과 28점 → 100점…` |
| `/b/services-health-dental/미소플러스치과` | `src/app/b/[key]/[brand]/page.tsx` | `미소플러스치과 AI 인용 패치 리포트 — 치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=미소플러스치과 AI 인용 패치 리포트 (치과)…` |
| `/q/services-health-dental/health-dental-best-wisdom-tooth` | `src/app/q/[key]/[slug]/page.tsx` | `“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변 — 치과 \| GEO Patch Studio` | `/api/og?title=“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변…` |
| **`/play/services-health-dental/health-dental-best-wisdom-tooth`** (v9) | `src/app/play/[key]/[slug]/page.tsx` | `“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 감별 도전장 — 3지선다 \| GEO Patch Studio` (desc 142~145자) | `/api/og?title=“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 감별 도전장&badge=치과 · 3지선다 도전장…` |
| `/design` | `src/app/design/page.tsx` | `디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 모바일 실측 \| GEO Patch Studio` | `/api/og?title=디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 실측…` |

- `sitemap.xml` **56개 URL**(홈·`/design`·`/c` 4·`/b` 4·`/q` 24·**`/play` 22**), `robots.txt` Allow + Sitemap, `noindex` 없음. `/play` 4개 업종 모두 200·title·desc(50~170자)·canonical·`og:image` 200 `image/png`를 verify6에서 확인(`meta_play_*` 20개 체크). 없는 질문 슬러그는 404.

### ⑦ 안정성 — 빈 결과·API 오류·느린 응답 화면 검증
- **업종 API 오류**: `/api/genrank/play` 500 응답을 Playwright로 주입 → `#play-error`(`role="alert"`) “업종 데이터를 불러오지 못했습니다 (HTTP 500). **다시 불러오기**” 표시, 버튼을 누르면 정상 복구(E2E `playErrorAlert`·`playErrorRetryRecovers`·`mobilePlayErrorAlert` ✓). 스크린샷 `v9-mobile-play-error.png`.
- **빈 결과**: 퀴즈 0개·역설 0개 업종 응답을 주입 → “이 업종은 질문별 AI 답변 발췌가 아직 없어 퀴즈 카드가 비어 있습니다…”와 “계산된 역설이 없습니다…” 안내(E2E `emptyQuizNote`·`emptyAnomalyNote`·`mobileEmptyState` ✓). 스크린샷 `v9-mobile-empty.png`.
- 기존 채점의 느린 응답(6초 안내·28초 자동 취소)·429/5xx/네트워크 메시지·URL 크롤 실패 격리·`not-found.tsx`·`error.tsx`·`loading.tsx` 유지. 도전장 페이지 없는 슬러그는 404.

### ⑧ 검증 기록 (v9, 2026-12-22)
```bash
npx tsc --noEmit && npm run lint && npm run build   # ✓ 정적 84페이지 (/play/[key]/[slug] 26 paths 포함)
GENRANK_API_KEY=… node projects/genrank-geo-rx-research/verify6.mjs   # 106/106 ✓ (verify6_out.json)
node projects/genrank-geo-rx-research/e2e6.mjs                        # Playwright 79/79 ✓ · 콘솔 에러 0 (e2e6_out.json)
```
- 홈 394,634B(로컬) / **394,934B(배포)** · `genrank.com/ko-kr/` 링크 86개 · 지도 링크 9개(3 역설×3) · 상태 바 필수 문구 6종 SSR · `/play/` 22개 정적 페이지·`sitemap.xml` 56 URL · verify6 **106/106** · e2e6 **79/79**(첫 화면 상태 바·퀴즈 폴드 안·정답 공개·지도 링크 3·결과 카드·확률 계산 33%·링크 복사·PNG `/api/og` 200·`.ics` 다운로드 `DTSTART 20261228T090000`·업종 전환·오류/빈 상태 주입·도전장 페이지 `?c=1` 카드 전환·새 측정 주차 배지 + 다시 채점·모바일 390×844 오버플로 0·터치 44px+·콘솔 에러 0).
- **배포 라이브 자가 점검(v9, `livecheck9.mjs` → `livecheck9_out.json`, 2026-12-22 08:14 KST)**: 배포 홈 200 · **394,934B < 400,000** · title `GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장 | GenRank` · desc 128자 · `/play/` 4개 업종 200·title `“{질문}” AI 인용 감별 도전장 — 3지선다 | GEO Patch Studio`·desc 136~145자·canonical·`og:image` 200 `image/png` · 없는 도전장 슬러그 404 · `sitemap.xml` 56 URL(`/play/` 22) · `/api/genrank/freshness` 200 · `/api/genrank/patch` 200 · **자가 URL 크롤 100/100**(13항목 전부 통과 · 본문 **26,886자** · JSON-LD `WebSite·WebApplication·Offer·Organization·FAQPage(5문항)` · H1 `AI가 실제로 인용한 문장, 맞혀 보세요`). 자가 크롤 결과 원본: `projects/genrank-geo-rx-research/v9/audit-prod-v9.json`.
- **커밋·배포**: `b09d75a` (v9 기능·스크린샷·README) → GitHub main 푸시 `7d32344..b09d75a` → Vercel 자동 배포 확인.

## 서버 API 호출 경로 (상세)


| 서버 라우트 | 호출하는 GenRank API v2 엔드포인트 | 역할 |
| --- | --- | --- |
| **`GET /api/genrank/play?category=…`** (v8 신규) | 예시 4개 업종: 스냅샷(`questionDigests` 320자 발췌 — 활성 질문 전체 22개 × 6답변) · 그 외: 실시간 rankings·matrix·citations·graph·questions·entities/search·entities/overview·questions/{slug}/results (10분 캐시) | 블라인드 퀴즈 카드(업종당 8개) + 실측 역설 3종. 업종 탭 전환 시 호출. 잘못된 키 400, 순위 없음 404 |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` · **`GET /entities/{1위·2위 slug}/overview`** · **`GET /questions/{slug}/results`**(스냅샷 요약 5질문×6답변) | **핵심 라우트.** 초안을 실제 AI 질문·인용 출처에 대조해 100점 채점 → 누락 질문·출처 구조 갭 → JSON-LD·Before→After 원고 패치 → 전/후 시뮬레이션 반환(+v7 `competitor`·`runnerUp`·`channelCitationMix`·`questionDigests`). body에 `url`(선택)이 있으면 `inspectSite` 실행 결과 `siteAudit`(13항목 + GenRank 교차 facts)도 함께 반환 |
| `GET/POST /api/genrank/audit` | `url`(+선택 `category`·`brand`) → 내부적으로 `patch`와 같은 GenRank 응답을 결합 | 내 홈페이지 URL만 단독 크롤 검사·교차 진단. `?url=…&category=…&brand=…` |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` (0건이면 `?q=`) | 업종 목록 서버 캐시 + 검색 |
| `GET /api/genrank/diagnose?category=...&brand=...` | `GET /categories/{key}/rankings` · `/matrix` · `/citations` · `/graph` · `/questions` · `GET /entities/search` | 경쟁 참고용 진단 JSON |
| `GET /api/genrank/freshness` | 직접 호출 없음(서버 캐시 상태·관측 최신 `week_start`·예시 스냅샷 주차) | 새 측정 주차 감지·캐시 폐기 상태, 재방문 알림 비교용 |
| `GET /api/og?title=…&sub=…&badge=…&foot=…` | 없음(로컬 폰트 서브셋 `public/fonts/noto-{sans,serif}-kr-og.ttf`) | **페이지별 동적 OG 이미지** 1200×630 PNG (`next/og` ImageResponse, 한글 렌더 확인) |

## 로컬 실행 및 검증

```bash
GENRANK_API_KEY=grk_... npm install && npm run build && npm run start   # http://localhost:3000 (Node.js 20.9+)
curl -s "http://localhost:3000/api/genrank/play?category=services-health-dental"   # v8: 블라인드 퀴즈 카드 8개 + 실측 역설 3종
curl -s http://localhost:3000/api/genrank/freshness                     # 캐시·측정 주차 상태 200
curl -s "http://localhost:3000/api/genrank/categories?q=치과"            # 업종 검색 200
curl -s -X POST http://localhost:3000/api/genrank/patch -H 'Content-Type: application/json' -d '{"category":"services-health-dental","brand":"미소플러스치과","draft":"20자 이상 초안","url":"https://my-site.com"}'   # 채점+패치+URL 크롤 검사
curl -s "http://localhost:3000/api/genrank/audit?url=https%3A%2F%2Fgenrank-geo-rx.vercel.app%2F&category=services-health-dental&brand=미소플러스치과"   # URL 크롤×GenRank 단독
curl -s -o og.png "http://localhost:3000/api/og?title=%EB%AF%B8%EC%86%8C%ED%94%8C%EB%9F%AC%EC%8A%A4%EC%B9%98%EA%B3%BC%20AI%20%EC%9D%B8%EC%9A%A9%20%ED%8C%A8%EC%B9%98&badge=28%EC%A0%90%20%E2%86%92%20100%EC%A0%90"   # 동적 OG PNG 200
```

- **검증 기록(v8, 2026-12-22)**: `npx tsc --noEmit` ✓ · `npm run lint` ✓ · `npm run build` ✓(정적 57페이지) · API·HTML·SSR 메타 검증 `projects/genrank-geo-rx-research/verify5.mjs` → `verify5_out.json` **72/72 통과** · Playwright E2E `projects/genrank-geo-rx-research/e2e5.mjs` → `e2e5_out.json` **51/51 통과**, 콘솔 에러 0 (첫 화면 퀴즈・정답 공개・연속 정답 localStorage・업종 전환 4종・역설 3종 분수/링크・퀴즈→1문장 패치 도전 질문 고정・실험실 토글 28→57・JSON-LD/.md/.ics/공유 링크 내보내기・“다음 할 일” 바・기본 열림 서랍 토글・2차 서랍 폼과 기존 결과・모바일 오버플로 0). v7 기록: `verify4_v7_out.json` 59/59 · `e2e4_v7_out.json` 60/60. v6: `verify4_out.json` 48/50 · `e2e4_out.json` 38/38.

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
- **Tailwind 4 반응형 배치(640 `sm` · 768 `md` · 1024 `lg`)**: 헤더 `flex-col sm:flex-row` · 히어로 1단(입력란 우선) · 입력 카드 `md:grid-cols-[1.05fr_1fr]` · **AI 인용 쟁탈 실험실 `lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]`(모바일 1단)** · **역설계 표 `min-w-[720px]` + `overflow-x-auto`** · 누가/언제 `sm:grid-cols-3` · 예시 결과 `lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]` · 패치 `lg:grid-cols-[1fr_300px]` · 교차 발견 `sm:grid-cols-2` · 버튼 `flex-col sm:flex-row` · `overflow-wrap: anywhere`.
- **390×844 실측(E2E, v9 `e2e6_out.json`)**: `innerWidth 390 / innerHeight 844` · `scrollWidth - innerWidth = 0`(홈·정답 공개·결과 카드·역설·도전장·빈 결과·오류 상태 모두) · 상태 바 358×52px·top 61px · 퀴즈 카드 top 346px · 보기 3개 90·90·113px(최소 52px) 끝 837px · 탭 44px×4 · 버튼 44px+ · 데스크톱 1280×900 카드 top 371px·보기 52px·끝 689px · 콘솔 에러 0.
- **디자인 명세 페이지** `/design`: 색 변수 8종(HEX·쓰임)·세리프/산세리프/모노 활자·브레이크포인트 표(390×844 / 640 / 768 / 1024)·실제 CSS 코드·스크린샷 4장.

## 주소별 `generateMetadata` + 동적 `og:image`

모든 공개 주소가 **자기 내용에 맞는** `title`·`meta description`·`canonical`·`og:image`·`twitter:image`를 `generateMetadata`로 따로 만들고, `og:image`은 `/api/og?title=…&badge=…&foot=…`가 페이지마다 다른 1200×630 PNG를 즉석에서 그립니다(`src/lib/og.ts`, `src/app/api/og/route.tsx`). 홈은 `src/app/page.tsx`, `/c`는 `src/app/c/[key]/page.tsx`, `/b`는 `src/app/b/[key]/[brand]/page.tsx`, `/q`는 `src/app/q/[key]/[slug]/page.tsx`, **`/play`는 `src/app/play/[key]/[slug]/page.tsx`**, `/design`은 `src/app/design/page.tsx`의 `generateMetadata`입니다.

| 주소 | title (예시 출력) | og:image (예시 출력, 모두 200 `image/png`) |
| --- | --- | --- |
| `/` | `GEO Patch Studio — 일일 AI 인용 블라인드 문장 게임 & 도전장 \| GenRank` (desc 128자) | `/api/og?title=AI가 실제로 인용한 문장, 맞혀 보세요 …&badge=치과 예시 28점 → 패치 후 100점&foot=데이터 출처: GenRank.com · 측정 주차 2026-52주 (2026-12-21 기준)` |
| `/c/services-health-dental` | `치과 AI 인용 패치 예시 — 미소플러스치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=치과 AI 인용 패치 — 미소플러스치과 28점 → 100점&badge=28점 → 100점&kicker=치과 업종 예시 리포트` |
| `/b/services-health-dental/미소플러스치과` | `미소플러스치과 AI 인용 패치 리포트 — 치과 (28점 → 100점) \| GEO Patch Studio` | `/api/og?title=미소플러스치과 AI 인용 패치 리포트 (치과)…` |
| `/q/services-health-dental/health-dental-best-wisdom-tooth` | `“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변 — 치과 \| GEO Patch Studio` | `/api/og?title=“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 패치 답변&badge=누락 질문…` |
| **`/play/services-health-dental/health-dental-best-wisdom-tooth`** (v9) | `/api/og?title=“사랑니 발치 잘하는 치과 추천해 줘” AI 인용 감별 도전장&badge=치과 · 3지선다 도전장…` |
| `/design` | `디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 모바일 실측 \| GEO Patch Studio` (desc 164자) | `/api/og?title=디자인 시스템 — 종이·잉크 에디토리얼 · 390×844 실측&badge=Design tokens · v9…` |

```bash
curl -s https://genrank-geo-rx.vercel.app/c/services-health-dental | grep -oE '<title>[^<]+|property="og:image" content="[^"]+|rel="canonical" href="[^"]+' | head -4
# → <title>치과 AI 인용 패치 예시 — 미소플러스치과 (28점 → 100점) | GEO Patch Studio</title>
# → property="og:image" content="https://genrank-geo-rx.vercel.app/api/og?title=치과+AI+인용+패치+...
# → rel="canonical" href="https://genrank-geo-rx.vercel.app/c/services-health-dental"
curl -sI "https://genrank-geo-rx.vercel.app/api/og?title=%EC%B9%98%EA%B3%BC%20AI%20%EC%9D%B8%EC%9A%A9%20%ED%8C%A8%EC%B9%98&badge=28%EC%A0%90%20%E2%86%92%20100%EC%A0%90" | grep -iE 'HTTP/|content-type'
# → HTTP/2 200 · content-type: image/png
```

- `sitemap.xml`에 홈·`/design`·`/c` 4개·`/b` 4개·`/q` 24개·**`/play` 22개(총 56개 URL)** 등록, `robots.txt`는 `Allow: /` + Sitemap, `noindex` 없음. 첫 HTML은 전부 서버 렌더(정적 생성 84페이지, 빌드 로그 `/play/[key]/[slug]` 26 paths 포함)이며 `layout.tsx`가 `WebSite`·`WebApplication`·`FAQPage` JSON-LD를 심습니다.
- **v9 메타 실측(verify6)**: 홈 description 128자 · `/c/services-health-dental` 152자 · `/b/…` 156자 · `/q/…` 147자 · `/design` 164자 · `/play/…` 142~145자로 모두 170자 이하이며, 각 페이지의 `og:image`(`/api/og?title=…`)가 200 `image/png`로 응답합니다(라우트별 title·description·canonical·og:image는 위 v9 표와 verify6_out.json).

## 내 진단 기록(localStorage) · 주간 재검사 알림 · 체크리스트 · 일정

- **첫 화면 바로 놀기(v9)**: 최상단 **상태 바**(이번 주 새 문제·연속 정답·최고·저장한 진단·지난주 대비) → H1 한 줄 + 누가·언제 부제 1줄 → **오늘의 AI 인용 블라인드 문장 게임** 카드가 스크롤 없이 보입니다(데스크톱 1280×900 카드 top 371px・보기 3개 끝 689px; 모바일 390×844 상태 바 52px・카드 top 346px・보기 3개 끝 837px). 이어서 “다음 할 일” 바 → 실측 역설 탐지기 3종 → 기본 열림 2차 서랍(내 원고·URL 올려서 실험하기 — 채점·패치 받기) → 실험실·역설계·교차 발견·예시 결과 상세·URL 크롤 예시 순입니다.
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

업종과 내 가게·서비스명, **발행 직전 초안**(홈페이지 소개글·FAQ·네이버 블로그 초안 모두 가능), 선택적으로 **내 홈페이지 URL**을 입력하면 아래 4단계 패치 리포트를 돌려줍니다. **v8 홈 첫 화면(서버 렌더 HTML)에는 AI 인용 블라인드 퀴즈 카드와 2026-52주 실측 역설 3종이 먼저 보이고, 2차 서랍(내 원고·URL 올려서 실험하기) 아래 AI 인용 쟁탈 실험실(치과 예시 28점 → 100점 실시간 토글), 경쟁사 인용 역설계 1:1 대조표, 교차 발견 5, URL 크롤 예시, 누락 질문·JSON-LD·원고 패치 미리보기가 바로 보입니다.** 예시 4개 업종은 원클릭 예시 초안 채우기 + 채점 버튼으로 바로 체험할 수 있습니다.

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

- 업종 페이지: `https://www.genrank.com/ko-kr/c/{categoryKey}` — 교차 발견 카드·URL 크롤 facts·결과 헤더·채점·갭·패치·시뮬레이션·참고 섹션·푸터
- 측정 주차(에디션) × 업종: `https://www.genrank.com/ko-kr/w/{2026-52}/c/{categoryKey}` — 측정 주차 배지·교차 발견 카드·푸터
- 질문 페이지: `https://www.genrank.com/ko-kr/q/{questionSlug}` — 모든 실제 질문 카드·FAQ 질문·질문별 페이지
- 브랜드 페이지: `https://www.genrank.com/ko-kr/e/{entitySlug}` — 매칭된 브랜드가 있으면 헤더·참고 섹션
- 전체 인용 출처: `https://www.genrank.com/ko-kr/sources` — 교차 발견·URL 크롤 facts·출처 유형 구조·인용 X-Ray·푸터
- 실제 인용 URL 예시: `citations.domains[].urls[]`의 개별 URL (교차 발견 03 카드에 링크)

### 고정 주소(정적 렌더) 페이지와 검색 노출

업종·브랜드·질문·디자인마다 따로 열리는 고정 주소 페이지를 제공합니다. 모두 서버에서 실제 채점·패치 엔진을 돌려 첫 HTML에 내용이 들어가며, 페이지별 `generateMetadata`로 title·description·canonical·동적 og:image를 가집니다.

| 주소 | 내용 | 예 |
| --- | --- | --- |
| `/` | 홈 (v9 상태 바 + 오늘의 AI 인용 블라인드 문장 게임・결과 카드・실측 역설 탐지기 + 2차 서랍 입력・예시 결과 미리보기・교차 발견・URL 크롤 예시) | https://genrank-geo-rx.vercel.app/ |
| `/c/{categoryKey}` | 업종별 예시 리포트 (스냅샷 4개 업종, 정적 생성) | `/c/services-health-dental` |
| `/b/{categoryKey}/{brand}` | 브랜드별 예시 리포트 (예시 4개 브랜드) | `/b/services-health-dental/미소플러스치과` |
| `/q/{categoryKey}/{questionSlug}` | GenRank 실제 질문별 패치 노트 (질문·패치 답변·누락 키워드) | `/q/services-health-dental/health-dental-best-wisdom-tooth` |
| **`/play/{categoryKey}/{questionSlug}`** (v9) | 친구가 보낸 AI 인용 감별 도전장 (같은 질문·같은 보기·같은 정답, 답하면 결과 카드·도전장 링크·지도·.ics) | `/play/services-health-dental/health-dental-best-wisdom-tooth` |
| `/design` | 디자인 시스템 명세 (색 변수·모바일 실측 치수·v9 실캡처) | `/design` |
| `/sitemap.xml`, `/robots.txt` | 전체 페이지 사이트맵(56 URL)·크롤링 허용 | `/sitemap.xml` |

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
- **반응형 레이아웃 (Tailwind CSS 4 · `sm` 640 / `md` 768 / `lg` 1024 / `xl` 1280)**: 헤더 `flex items-center justify-between`(모바일 한 줄, 측정 주차 칩은 `sm` 이상) · 첫 화면 퀴즈 카드 1열・보기 버튼 `w-full` · 역설 카드 `sm:grid-cols-[7.5rem_minmax(0,1fr)]`・분수 칩 `sm:basis-[calc(50%-…)] xl:basis-[calc(25%-…)]` · 실험실 `lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]` · 교차 발견 `sm:grid-cols-2` · 본문 `overflow-wrap: anywhere; word-break: keep-all`(`src/app/globals.css`).
- **검증 기록 (Playwright E2E v9, `projects/genrank-geo-rx-research/e2e6.mjs` → `e2e6_out.json`)**: 390×844 모바일에서 `mobileOverflowHome`·`mobileOverflowReveal`·`mobileOverflowAnomaly`·`mobileChallengeOverflow` 모두 0 · `mobileRevisitBarCompact true`(52px) · `mobileQuizAboveFold true`(카드 top 346px・마지막 보기 bottom 837px) · `mobileTouchTargets true`(탭 44px・보기 최소 52px・버튼 44px) · `mobileTypography true`(질문 21px・보기 14px・H1 28.8px) · `mobileShareButtons44 true` · `mobileAnomalyIcs44 true` · `mobilePlayErrorAlert`·`mobileEmptyState` true · 콘솔 에러 0.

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
- `GET /categories/{key}/citations?language=ko&limit=20&urls=3` — 9개 도메인 유형별 인용 비중 · 실제 인용 도메인·URL(출처 유형 구조 갭·예시 제목·교차 발견·URL 교차)
- `GET /categories/{key}/rankings?language=ko&limit=20` — 1~20위 순위·점수 격차·전주 순위 + `week_start`(측정 주차)
- `GET /categories/{key}/matrix?language=ko&limit=10` (+ `pin={entityId}`) — 6개 AI별 언급/시도 횟수 (4주) — 교차 발견 01·02·04
- `GET /categories/{key}/graph?language=ko` — 동시 언급 경쟁사 · 도메인 → 브랜드 인용 흐름 — 교차 발견 05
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
    scripts/enrich-samples.mjs        # v7: 1·2위 overview + 질문별 실제 AI 답변 요약(enrich) 스크립트
    scripts/refresh-digests.mjs       # v8: 활성 질문 전체(22개) questions/{slug}/results → 320자 발췌 요약 갱신
    api/genrank/play/route.ts         # v8: 블라인드 퀴즈 카드 + 실측 역설 3종 (예시 4업종 스냅샷 · 그 외 실시간 캐시)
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
    DiagnosisApp.tsx                  # 홈 (v8 첫 화면 퀴즈·역설 → 2차 서랍 입력 → 결과·기록·알림·느림 안내)
    PlayGround.tsx                    # v8: 블라인드 퀴즈 카드·정답 해설·연속 정답 localStorage·역설 탐지기·업종 전환
    LandingExamplePreview.tsx         # 홈 실험실·역설계·교차 발견·예시 결과·URL 크롤 (서버 렌더)
    CitationLab.tsx                   # AI 인용 쟁탈 실험실 — 초안 편집·블록 5개 토글·인용 프리뷰 (v7)
    CompetitorReverse.tsx             # 경쟁사 인용 역설계 1:1 대조표 (v7)
    FindingsSection.tsx               # 교차 계산 발견 카드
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
    findings.ts                       # 교차 계산 발견 (Zero-Mention Gap·경쟁사 출처 스택·채널별 인용 유형 등)
    competitor.ts                     # 엔티티 개요 → 경쟁사 뷰·약한 질문·인용 출처 스택·채널 인용 유형 (v7)
    quiz.ts                           # v8: AI 답변 발췌 문장 추출·3지선다 카드 조립(정답=실측 발췌, 오답=다른 질문+홍보 문장)
    anomalies.ts                      # v8: 무주공산·공식 사이트 실종·채널 불일치 역설 계산 (분자/분모·GenRank 링크)
    play.ts                           # v8: 예시 4업종 스냅샷/실시간 업종 → 퀴즈+역설 번들 (10분 캐시)
    lab.ts                            # 실험실 블록 5개 파싱·토글 조합·인용 문장 추출·재계산 (v7)
    siteaudit.ts                      # URL 검증·SSRF 가드·HTML 파싱·13항목·GenRank 결합 (신규)
    og.ts                             # 동적 OG URL 헬퍼 (신규)
    week.ts · weekly.ts · maker.ts · links.ts · exampleData.ts · labels.ts · types.ts · examples.ts
  data/
    categories-snapshot.json          # 업종 목록 스냅샷(라이브 실패 시 폴백)
    samples/*.json                    # 예시 4개 업종 실측 응답 스냅샷 (측정 주차 2026-52주) + v7: topBrandOverview·runnerUpOverview·questionDigests
    site-audit-sample.json            # 실제 URL 크롤 예시(자가 크롤 2026-12-22 v8.1 배포 캡처, 100/100 · 399,503B · 26,443자)
public/
  og.png · screenshots/*.png · fonts/noto-{sans,serif}-kr-og.ttf · fonts/OFL.txt
```

## 배포 (Vercel)

- Vercel 프로젝트 `genrank-geo-rx` (team `dddd-9eb6`)가 GitHub `main` 브랜치와 연결되어 있으며, `main`에 푸시할 때마다 자동으로 프로덕션 배포됩니다.
- 환경변수 `GENRANK_API_KEY`는 Vercel 프로젝트의 **Production / Preview** 환경에 `Sensitive` 타입으로 등록되어 있으며, 이 저장소에는 값이 없습니다.
- 이 저장소를 다른 Vercel 계정으로 직접 배포하려면: `vercel.com/new`에서 저장소 Import → Environment Variables에 `GENRANK_API_KEY` 입력 → Deploy.
- 한글 폰트 서브셋(`public/fonts/noto-*-kr-og.ttf`)은 `/api/og`가 `process.cwd()/public/fonts`에서 읽습니다(SIL OFL 1.1, `public/fonts/OFL.txt`).
