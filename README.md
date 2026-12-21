# GEO Patch Studio — AI 인용 블라인드 퀴즈 & 2026-52주 실측 역설 탐지기

> **GenRank 공모전 개발 트랙 출품작 · 참가번호 0197** — 첫 화면에서 바로 노는 **AI 인용 블라인드 퀴즈**와 **2026-52주 실측 역설 탐지기**.
> v8 핵심 경험: ① 2026-52주 GenRank가 수집한 **실제 AI 답변 발췌**와 미인용 홍보 문장을 섞은 3지선다를 풀면 **실제 인용 AI 채널·출처 도메인·근거 원문·GenRank 질문 링크**가 펼쳐지고, ② 업종을 바꾸면 **무주공산(Zero-Mention Gap)·공식 사이트 실종(External Citation Skew)·채널 불일치(Channel Split)** 역설 3종이 **분자/분모·측정 주차·GenRank 원문 링크**와 함께 열리며, ③ “이 질문의 내 1문장 패치 도전”으로 들어가면 문장 블록을 켜고 끄며 **점수·질문 커버를 즉시 재계산**하고 JSON-LD·체크리스트 `.md`·재검사 `.ics`·공유 링크로 내보냅니다. 내 초안·홈페이지 URL 채점·패치·크롤·JSON-LD 엔진은 **2차 탭/서랍(내 원고·URL 올려서 실험하기)**으로 그대로 유지합니다.
> 데이터 출처: **GenRank.com** (https://www.genrank.com) · 측정 주차 **2026-52주 (2026-12-21 기준, API week_start 2026-12-20)** · 방법론 v7.2 · 배포 https://genrank-geo-rx.vercel.app · GitHub https://github.com/taehwan2450-wq/genrank-geo-rx · 시연 영상 https://youtu.be/eWOXFRg4V-Y

## 실제 화면 — 데스크톱 1280×900 · 모바일 390×844 (Playwright 실캡처, 저장소에 원본 포함)

| 첫 화면 — AI 인용 블라인드 퀴즈 1280×900 | 정답 공개 — 채널·출처 도메인·근거 원문·GenRank 링크 |
| --- | --- |
| ![v8 데스크톱 첫 화면 블라인드 퀴즈](docs/screenshots/v8-desktop-quiz.png) | ![v8 데스크톱 정답 공개](docs/screenshots/v8-desktop-reveal.png) |

| 2026-52주 실측 역설 탐지기 1280×900 | 퀴즈 → 1문장 패치 도전 실험실 1280×900 |
| --- | --- |
| ![v8 실측 역설 탐지기](docs/screenshots/v8-desktop-anomalies.png) | ![v8 1문장 패치 도전 실험실](docs/screenshots/v8-desktop-challenge-lab.png) |

| 모바일 첫 화면 390×844 | 모바일 정답 공개 | 모바일 역설 탐지기 |
| --- | --- | --- |
| ![v8 모바일 첫 화면](docs/screenshots/v8-mobile-quiz.png) | ![v8 모바일 정답 공개](docs/screenshots/v8-mobile-reveal.png) | ![v8 모바일 역설 탐지기](docs/screenshots/v8-mobile-anomaly.png) |

- 원본: `docs/screenshots/` — v8 신규 `v8-desktop-quiz.png` · `v8-desktop-reveal.png` · `v8-desktop-anomalies.png` · `v8-desktop-challenge-lab.png` · `v8-mobile-quiz.png` · `v8-mobile-reveal.png` · `v8-mobile-anomaly.png` (기존 `home.png`·`mobile-home.png`도 v8 첫 화면으로 교체). 같은 원본을 `public/screenshots/`에 두어 `/design` 페이지에서도 보여 줍니다.
- **디자인 명세(텍스트)**: 종이 `#f2eee4` · 먹색 `#1c1917` · 주황 한 점 `#c2410c` · 카드 `#fbf9f3`(그림자 없음 · 1px 잉크 테두리) · 제목 세리프(Noto Serif KR·Nanum Myeongjo) · 본문 산세리프(Pretendard 계열) · 수치/코드 모노스페이스 · 모서리 0.75rem(`sm` 640 · `md` 768 · `lg` 1024 · `xl` 1280). 그라데이션·이모지 아이콘·유령 카드 격자 없음. 퀴즈 카드와 역설 카드는 종이 위 **잉크 괘선(괘선 2px)과 여백**으로 나눈 편집 레이아웃입니다.
- **첫 화면 실측(E2E)**: 데스크톱 1280×900 — H1 한 줄 + 누가·언제 부제 1줄 아래 **퀴즈 카드 top 288px**, 보기 3개 끝 **548px**(스크롤 없이 전체 선택 가능). 모바일 390×844 — 헤더 한 줄, **퀴즈 카드 top 320px**, 보기 3개 끝 **707px**(첫 화면 844px 안). 가로 오버플로 `scrollWidth - innerWidth = 0`(홈·정답 공개·역설·실험실·리포트).
- **홈 HTML 399,503바이트**(< 자사 URL 크롤 400KB 상한, v8.1 배포 실측) — 로컬 빌드 399,203바이트 — 초기 SSR에는 퀴즈 카드 1개(발췌 240자)와 치과 역설 3종만 싣고, 하이드레이션 직후·업종 전환 시 `GET /api/genrank/play`가 전체 카드(업종당 8개)로 채웁니다.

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
| **`GET /api/genrank/play?category=…`** (**v8 신규**) | 예시 4개 업종: 저장된 스냅샷(`questions/{slug}/results` 요약 320자 발췌 — 활성 질문 전체) · 그 외 업종: 실시간 `GET /categories/{key}/rankings` · `/matrix` · `/citations` · `/graph` · `/questions` · `GET /entities/search` · `GET /entities/{id}/overview` · `GET /questions/{slug}/results`(+10분 캐시) | **블라인드 퀴즈 카드**(정답=실제 AI 답변 발췌, 오답=다른 질문 실제 발췌+미인용 홍보 문장) + **실측 역설 3종**(무주공산·공식 사이트 실종·채널 불일치, 분자/분모·측정 주차·GenRank 원문 링크) |
| `POST /api/genrank/patch` | `GET /categories/{key}/questions` · `/citations` · `/rankings` · `/matrix` · `/graph` · `GET /entities/search` · `GET /entities/{1위·2위 slug}/overview` · `GET /questions/{slug}/results`(스냅샷 요약 5개 질문 × 6답변) | 초안 100점 채점 → 누락 질문 갭 → 경쟁사 인용 역설계(`diagnosis.competitor`·`runnerUp`) · 채널별 인용 유형(`channelCitationMix`) · 실제 AI 답변 요약(`questionDigests`) → JSON-LD·원고 패치 → 전/후 시뮬레이션 (+`url`이 있으면 실제 URL 크롤 검사 13항목·GenRank 교차 facts) |
| `GET/POST /api/genrank/audit` | 같은 GenRank 응답 + URL 크롤 | 내 홈페이지 URL만 단독 크롤 검사 × GenRank 교차 진단 |
| `GET /api/genrank/categories?q=치과` | `GET /categories?language=ko` | 업종 목록·검색 서버 캐시 |
| `GET /api/genrank/diagnose?category=…&brand=…` | rankings · matrix · citations · graph · questions · entities/search · entities/overview | 경쟁 참고 진단 JSON |
| `GET /api/genrank/freshness` | 서버 캐시 상태·관측 최신 `week_start` | 새 측정 주차 감지·재방문 알림 비교 |
| `GET /api/og?title=…` | 없음(로컬 폰트 서브셋 `public/fonts/noto-{sans,serif}-kr-og.ttf`) | 페이지별 동적 OG 이미지 1200×630 PNG |

## 이번 v8 업그레이드 — 첫 화면 정체성을 “브랜드 진단 폼”에서 “실측 AI 인용 블라인드 퀴즈 & 문장 역전 편집실 + 역설 탐지기”로 전환

v7의 최대 감점(독창성 0.8/10 · 데이터의 새 쓰임 0.8/5 조건 · 첫 화면 바로 쓰기 1.7/5 · 모바일 완성도 2.5/5)을 정조준해 **첫 화면의 주인공을 데이터 퀴즈로 바꿨습니다.** 기존 채점·패치·크롤·JSON-LD 엔진과 `/c/`·`/b/`·`/q/` 라우트는 버리지 않고 **2차 탭/서랍**으로 내려 그대로 동작합니다.

### ① 첫 화면 즉시 플레이 — 「AI가 실제로 인용한 문장 맞히기」 블라인드 퀴즈 (`src/lib/quiz.ts`, `src/components/PlayGround.tsx`)
- **H1 한 줄 + 부제 1줄만** 두고, 그 아래(스크롤 없이) **업종 탭(치과·외식 프랜차이즈·스터디카페·이커머스 플랫폼)**과 3지선다 퀴즈 카드가 바로 보입니다. 설명·폼보다 **탭해서 노는 카드가 먼저**입니다.
- **정답은 100% 실측 데이터**: `GET /questions/{slug}/results`(스냅샷 2026-52주, 활성 질문 전체 22개 × 6개 AI 답변, 발췌 320자)에서 실제 AI 답변 문장을 뽑습니다. 하드코딩 문장·가짜 답변 없음.
- **보기 3개 구성**: ① 실제 AI 답변 발췌(정답, 인용 출처 도메인이 있는 답변만) ② 같은 업종 **다른 질문**의 실제 AI 답변 발췌(질문이 달라 오답) ③ **미인용 일반 홍보 문장**(업종·브랜드명으로 조립한 홍보 문구, AI 답변 아님). 순서는 카드 ID 해시로 결정적으로 섞어 SSR·클라이언트가 같습니다.
- **누르면 즉시 해설**: 정답/오답 + **실제 인용 AI 채널**(Claude Haiku 5.5 · Gemini 3.5 Flash-Lite · GPT-6 Luna · Google AI Overviews · Naver AI Tab · Naver AI Briefing) + **출처 도메인·유형**(예: dentstat.com · 기타·공식사이트) + **근거 원문 발췌 320자** + **측정 주차 2026-52주** + **GenRank 질문 페이지 직접 링크**(`https://www.genrank.com/ko-kr/q/{slug}`) + AI가 실제로 인용한 페이지 링크 + 오답 2개의 해설.
- **계속 노는 장치**: “다음 문제 풀기 →”로 업종당 8문제(초기 SSR 3문제, 탭 전환 시 전체)를 순환, 연속 정답·정답률·최고 연속을 `localStorage(geopatch:quiz:v1)`에 기록. 카드 하단 **“이 질문의 내 1문장 패치 도전 ↗”** 버튼이 ③의 실험실로 연결합니다.
- **치과 Q1 실측 예**: “사랑니 발치 잘하는 치과 추천해 줘” → 정답 문장은 Claude Haiku 5.5 답변의 “사랑니 발치를 잘하는 치과는 지역에 따라 달라서, 사시는 곳(시·구)을 알려주시면 더 정확히 찾아볼 수 있어요.”, 인용 출처 `dentstat.com`(강남구 사랑니 발치 치과 추천 5곳 · 2026). 오답: 미소플러스치과 미인용 홍보 문장 / “치과대학병원 중에 진료 잘하는 곳 어디야?”(구글 AI 개요 실제 답변).

### ② 데이터의 새 쓰임 — 「2026-52주 실측 역설 탐지기 (Live Anomaly Finder)」 (`src/lib/anomalies.ts`)
선택한 업종의 GenRank API v2 응답(**rankings · matrix · entities/{id}/overview · questions/{slug}/results · citations**)을 교차 연산해, 이 서비스가 아니면 보기 어려운 **실측 역설 3종**을 자동 계산합니다. 각 카드에 **분자/분모 · 측정 주차(2026-52주) · 원문 링크**가 붙습니다.

| 역설 | 계산 (치과 2026-52주 실측) | 다른 3개 업종 실측 |
| --- | --- | --- |
| **역설 01 무주공산 (Zero-Mention Gap)** | 종합 1위 서울대학교치과병원: 전체 4주 포함률 **46/237 (19.4%)**인데 “사랑니 발치 잘하는 치과 추천해 줘”에서는 **1/26 (3.9%) · 주 채널 6개 중 5개 0회**. 실제 AI 답변 6개 중 출처 있는 답변 6개, 빈자리 최다 인용 도메인 **dentstat.com 2/6답변**(Claude·네이버 AI 브리핑) · blog.naver.com 1/6(네이버 AI 브리핑) · byesarange.com 1/6(구글 AI 개요) · cafe.naver.com 1/6(네이버 AI 브리핑). 같은 1위가 “치과대학병원…” 질문에선 **92.3%(24/26회)** 독점 | 스터디카페 Jaksim 5/26(19.2%)·4/6채널 0회·blog.naver.com 3/6답변 / 외식 맘스터치 떡볶이 질문 상위 10개 밖·실제 답변 6개 중 0개 언급·the-edit.co.kr 3/6답변 / 이커머스 스마트스토어 해외판매 질문 상위 10개 밖·0/6 언급·blog.naver.com 2/6답변 |
| **역설 02 공식 사이트 실종 (External Citation Skew)** | 1위 서울대학교치과병원을 언급한 답변 인용 출처 10개 합계 **63답변 중 자사 도메인 0/63(0%) · 외부 63/63(100%)** · 포털·블로그·커뮤니티·디렉터리 의존 **39/63(61.9%)**(blog.naver.com 14 · goodhosrank.com 10 · genrank.com 9 …). **2위 유디치과는 자사 도메인 udh.co.kr 8/56(14.3%)** | 스터디카페 0/141 vs 2위 0/103 / 외식 맘스터치 0/66(공식 사이트 momstouch.co.kr 0답변) vs 2위 샐러디 salady.com **6/43(14.0%)** / 이커머스 스마트스토어 0/158 vs 2위 Cafe24 cafe24.com **24/243(9.9%)** |
| **역설 03 채널 불일치 (Channel Split)** | “어린이 치과 잘 보기로 유명한 곳 추천해 줘”에서 **5개 채널이 서로 다른 5개 브랜드**를 1순위로 언급(Claude→사직어린이치과 · Gemini→CDC어린이치과병원 · 구글 AI 개요→아이편한 소아치과 · 네이버 AI탭→바르고튼튼한어린이치과의원 · 네이버 AI 브리핑→잘해주는치과). 업종 인용 유형에선 **포털·블로그 인용률 네이버 AI 브리핑 3/5(60%) vs ChatGPT 0/5(0%) → 60%p** | 스터디카페 4/5채널·포털 100%p(네이버 브리핑 5/5 vs ChatGPT 0/5) / 외식 4/6채널·포털 88%p / 이커머스 5/6채널·포털 100%p(네이버 AI탭 6/6 vs Claude 0/6) |
- **업종 전환**: 탭을 누르면 `GET /api/genrank/play?category=…`가 그 업종의 퀴즈 8개와 역설 3종을 다시 계산합니다. 예시 4개 업종 외 임의 업종도 실시간 API 경로로 같은 계산을 수행합니다(실제로 `software-ai-assistants`로 실시간 검증: 역설 3종·퀴즈 6개 생성 확인, 10분 캐시).
- **분자/분모 표기**: 모든 역설 카드의 분수 칩에 `numerator/denominator + 단위 + 값(%)`, 근거 API 경로(`GET /entities/{id}/overview → … × GET /questions/{slug}/results → …`), GenRank 원문 직접 링크(`/ko-kr/q/…` · `/ko-kr/e/…` · `/ko-kr/c/…` · `/ko-kr/w/2026-52/c/…` · `/ko-kr/sources`)가 들어갑니다. 홈 HTML에 역설 카드당 GenRank 링크가 3개 이상 붙습니다.

### ③ 무주공산 질문 1문장 쟁탈전 — 퀴즈에서 실험실로 (`CitationLab` v8 확장, `preferredSlug`)
- 퀴즈 카드의 **“이 질문의 내 1문장 패치 도전”**을 누르면 예시 초안으로 채점이 돌고, `pickLabTargetQuestion`이 **그 퀴즈 질문을 실험실 대상 질문으로 고정**합니다(카드 상단 “퀴즈에서 고른 질문 ‘…’ 고정” 표시). “떡볶이 프랜차이즈 추천해 줘”처럼 1위가 비어 있는 질문도 그대로 대상이 됩니다.
- 기존 블록 토글 엔진 재사용: 문장 블록 5개(핵심 요약·질문형 소제목·질문별 답변·1위 비교·측정 주차 근거)를 켜고 끄거나 초안을 직접 고치면 **같은 채점 엔진이 점수·질문 커버·출처 유형 적합도·인용 후보 문장**을 즉시 다시 계산합니다(치과 예시 28→57→95→96→96→100점, 질문 커버 0/5→5/5).
- **결과 내보내기(v8 추가)**: 실험실 바로 아래 “이 원고로 내보내기” 바에서 ① **JSON-LD 복사**(지금 원고 기준 FAQPage) ② **체크리스트 .md**(점수·커버·대상 질문·인용 후보 문장·JSON-LD·현재 원고) ③ **재검사 일정 .ics**(다음 주 월요일 09:00–09:30 KST·30분 전 알림·공유 링크) ④ **공유 링크 복사**(`/?category=…&brand=…&draft=…`). 기존 결과 `ActionBar`의 JSON-LD·원고·`.md`·`.ics`·ShareSection도 그대로 유지합니다.

### ④ 2차 탭/서랍 — “내 원고·URL 올려서 실험하기” (`#editor-drawer`)
- **기본 열림** 서랍(`aria-expanded=true`, 헤더의 “접기/열어서 내 초안 넣기” 버튼으로 접기/펼치기)으로, 퀴즈·역설 아래로 스크롤하면 바로 이어서 내 초안을 넣을 수 있습니다. 퀴즈 바로 아래 **“다음 할 일” 바**(`#cta-open-editor` 내 초안·URL 넣고 100점 채점 + 패치 받기 ↓ / `#cta-example-patch` 치과 예시 초안으로 바로 패치 받기 →)가 다음 행동을 한 줄로 안내합니다. 서랍에는 기존 입력 카드(업종·가게명·초안·선택 URL), 원클릭 예시 4종, 내 진단 기록(localStorage), 새 측정 주차 알림, 100점 채점·누락 질문 갭·JSON-LD·Before→After 원고 패치·전/후 시뮬레이션·URL 크롤 13항목·교차 발견·경쟁사 인용 역설계가 **v7과 동일하게** 동작합니다.
- 아래에는 예시 결과 미리보기(`#example-result`)·AI 인용 쟁탈 실험실(`#hijack-lab`)·경쟁사 인용 역설계(`#competitor-reverse`)·교차 발견(`#findings`)·URL 크롤 예시(`#url-audit-sample`)가 그대로 있고, `/c/`·`/b/`·`/q/` 정적 리포트 라우트도 유지됩니다.

### ⑤ GenRank.com 연결 — 데이터마다 일반 `<a href>`
- **퀴즈 해설**: 질문 페이지 `/ko-kr/q/{slug}` + 측정 주차 에디션 `/ko-kr/w/2026-52/c/{key}` + AI가 실제 인용한 원문 URL.
- **역설 카드**: 분수 칩마다 그 수치의 원문 페이지(질문·브랜드·에디션) 링크 + 카드 하단 링크 줄(질문·브랜드 엔티티·업종·에디션·전체 인용 출처). 방문자 수 기준으로 홈 HTML 안에 `genrank.com/ko-kr/` 링크가 20개 이상 박혀 있습니다.
- **기존 화면**: 실험실·역설계·교차 발견·ActionBar·결과 헤더·푸터의 질문/브랜드/업종/에디션/출처 링크 유지.

### ⑥ 안정성·빈 결과·오류 상태
- **업종 전환 실패**: `GET /api/genrank/play` 실패 시 카드 자리에 `role="alert"` “업종 데이터를 불러오지 못했습니다 (HTTP n)” + **다시 불러오기** 버튼.
- **빈 결과**: 퀴즈 카드 0개 업종은 “질문별 AI 답변 발췌가 아직 없어 퀴즈 카드가 비어 있습니다…” 안내, 역설 0개 업종은 “GenRank 실측 응답이 아직 충분하지 않아 계산된 역설이 없습니다…” 안내. 기존 채점의 빈 질문·빈 인용 안내(`role="status"`)도 유지.
- **느린 응답/오류**: 채점 요청 6초 후 느림 안내·28초 자동 취소·다시 시도, HTTP 429/5xx/네트워크/400 메시지, URL 크롤 실패는 URL 섹션에만 표시, `not-found.tsx`·`error.tsx`·`loading.tsx` 유지. 잘못된 업종 키는 400 `INVALID_CATEGORY`, 순위 없는 업종은 404.

### ⑦ 디자인과 만듦새 — 화면 증거를 저장소에 박음
- v8 신규 실캡처 7장(위 표 + 퀴즈→실험실 1장)을 `docs/screenshots/`에 커밋하고 README 최상단·`/design`에 배치했습니다.
- 종이·잉크 활자 체계 유지: 퀴즈 검은 머리띠 + 종이 카드 + A/B/C 사각 보기 + 정답 초록/오답 로즈 테두리, 역설은 번호(`역설 01`)·괘선·분수 칩의 편집 레이아웃. 그라데이션·이모지·그림자 0.
- 모바일 390×844: 헤더 한 줄(측정 주차 칩·공모전 배지는 `sm` 이상), 업종 탭 한 줄 가로 스크롤(`sm` 이상 줄바꿈), 퀴즈 카드·보기 3개·다음 문제 버튼까지 첫 화면 안(카드 top 320px · 보기 끝 707px), 가로 오버플로 0.

```bash
# 검증 (v8, 2026-12-22)
npx tsc --noEmit && npm run lint && npm run build     # ✓ 정적 57페이지
node projects/genrank-geo-rx-research/verify5.mjs      # API·HTML·SSR 메타·실시간 업종 72/72 ✓ (verify5_out.json)
node projects/genrank-geo-rx-research/e2e5.mjs         # Playwright 51/51 ✓ · 콘솔 에러 0 (e2e5_out.json)
```

### ⑧ v8.1 보완 — 첫 v8 심사 피드백(50.1/80)에서 지적된 3개 지점을 반영
- **누가·언제를 첫 화면 한 줄에 복원**: 부제를 “월요일 아침 AI에 내 가게가 안 보여 답답한 소상공인·마케터가 30초 만에 푸는 문제 — 2026-52주 GenRank 실측 인용 블라인드 퀴즈 & 역설 탐지기.”로 구체화(지적: “어떤 사람이 어떤 순간에 여는지 첫 화면에 정해져 있지 않음” 0/3).
- **바로 이어서 할 일을 화면에서 분명히**: 퀴즈 아래 “다음 할 일” 바 추가, 2차 서랍을 기본 열림으로 바꿔 스크롤하면 바로 채점·패치 폼이 이어지고, 퀴즈의 “이 질문의 내 1문장 패치 도전” 버튼이 실험실로 연결(지적: “결과에서 할 일을 이어 가는 흐름이 뚜렷하지 않음” 2.5/5).
- **모바일 정돈**: 공모전 배지 숨김·업종 탭 한 줄 스크롤·측정 주차 줄 분리로 카드 시작 320px·보기 끝 707px(첫 화면 안). 빈 결과·느린 응답(6초 안내·28초 자동 취소)·API 오류 안내 문구를 서랍 설명에도 명시.

### ⑨ 실제 URL 크롤 검사 × GenRank 교차 (유지 · v8 배포 자가 크롤 재캡처)
- 입력란 “04 내 홈페이지 URL”에 주소를 넣으면 `POST /api/genrank/patch`(또는 `GET/POST /api/genrank/audit`)가 서버에서 실제 페이지 HTML을 크롤(8초·사설망 SSRF 차단)해 **13항목(배점 합 100)**을 검사하고 GenRank 활성 질문·인용 도메인·최다 인용 유형과 대조합니다(`src/lib/siteaudit.ts`). 홈의 `#url-audit-sample`은 이 사이트 자신을 같은 엔진으로 크롤한 실제 예시입니다.
- **v8.1 배포(2026-12-22 07:41 KST) 자가 크롤 실측 — 100/100, 13항목 모두 통과**: title 63자 · meta description **143자** · og:image · canonical · viewport · lang=ko · JSON-LD 1개(WebSite·WebApplication·Offer·Organization·FAQPage 5문항) · h1 `AI가 실제로 인용한 문장, 맞혀 보세요` · 본문 **26,443자** · 홈 HTML **399,503바이트**(< 400,000 상한). 교차 facts: `GenRank 활성 질문 5개 중 5개 답함` · `AI 인용 출처 46건(도메인 20개)에 이 도메인은 0건` · `최다 인용 유형 기타·공식사이트(50%) 대비 FAQ 5문항·스키마 있음`. 이 결과를 `src/data/site-audit-sample.json`(v8.1 캡처)에 저장해 홈의 예시 섹션에 그대로 보여 줍니다.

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
- **390×844 실측(E2E, v7)**: `innerWidth 390 / innerHeight 844` · `scrollWidth - innerWidth = 0`(홈·실험실·리포트·패치 섹션 스크롤 후 모두) · 모바일 홈에서 폼 top 503px·초안 입력칸 top 724px로 첫 화면(844px) 안에 입력란이 들어옴 · 데스크톱 1280×900에서 폼 top 326px·초안 451px · 콘솔 에러 0.
- **디자인 명세 페이지** `/design`: 색 변수 8종(HEX·쓰임)·세리프/산세리프/모노 활자·브레이크포인트 표(390×844 / 640 / 768 / 1024)·실제 CSS 코드·스크린샷 4장.

## 주소별 `generateMetadata` + 동적 `og:image`

모든 공개 주소가 **자기 내용에 맞는** `title`·`meta description`·`canonical`·`og:image`·`twitter:image`를 `generateMetadata`로 따로 만들고, `og:image`은 `/api/og?title=…&badge=…&foot=…`가 페이지마다 다른 1200×630 PNG를 즉석에서 그립니다(`src/lib/og.ts`, `src/app/api/og/route.tsx`). 홈은 `src/app/page.tsx`, `/c`는 `src/app/c/[key]/page.tsx`, `/b`는 `src/app/b/[key]/[brand]/page.tsx`, `/q`는 `src/app/q/[key]/[slug]/page.tsx`, `/design`은 `src/app/design/page.tsx`의 `generateMetadata`입니다.

| 주소 | title (예시 출력) | og:image (예시 출력, 모두 200 `image/png`) |
| --- | --- | --- |
| `/` | `GEO Patch Studio — AI 인용 블라인드 퀴즈 & 2026-52주 실측 역설 탐지기 \| GenRank` | `/api/og?title=AI가 실제로 인용한 문장, 맞혀 보세요 …&badge=치과 예시 28점 → 패치 후 100점&foot=데이터 출처: GenRank.com · 측정 주차 2026-52주 (2026-12-21 기준)` |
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

- `sitemap.xml`에 홈·`/design`·`/c` 4개·`/b` 4개·`/q` 24개(총 34개 URL) 등록, `robots.txt`는 `Allow: /` + Sitemap, `noindex` 없음. 첫 HTML은 전부 서버 렌더(정적 생성 57페이지, 빌드 로그)이며 `layout.tsx`가 `WebSite`·`WebApplication`·`FAQPage` JSON-LD를 심습니다.
- **v8 메타 실측(verify5)**: 홈 description 143자 · `/c/services-health-dental` 152자 · `/b/…` 156자 · `/q/…` 147자 · `/design` 161자로 모두 170자 이하이며, 각 페이지의 `og:image`(`/api/og?title=…`)가 200 `image/png`로 응답합니다. `/c` 본문 46,447자・`/q` 1,321자 SSR 확인.

## 내 진단 기록(localStorage) · 주간 재검사 알림 · 체크리스트 · 일정

- **첫 화면 바로 놀기(v8.1)**: H1 한 줄 + 누가·언제 부제 1줄 아래 **AI 인용 블라인드 퀴즈**가 스크롤 없이 보입니다(데스크톱 1280×900 퀴즈 카드 top 288px・보기 3개 끝 548px; 모바일 390×844 카드 top 320px・보기 3개 끝 707px). 이어서 “다음 할 일” 바 → 실측 역설 탐지기 3종 → 기본 열림 2차 서랍(내 원고·URL 올려서 실험하기 — 채점·패치 받기) → 실험실·역설계·교차 발견·예시 결과 상세·URL 크롤 예시 순입니다.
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
| `/` | 홈 (v8 첫 화면 블라인드 퀴즈 + 실측 역설 탐지기 + 2차 서랍 입력・예시 결과 미리보기・교차 발견・URL 크롤 예시) | https://genrank-geo-rx.vercel.app/ |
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
- **반응형 레이아웃 (Tailwind CSS 4 · `sm` 640 / `md` 768 / `lg` 1024 / `xl` 1280)**: 헤더 `flex items-center justify-between`(모바일 한 줄, 측정 주차 칩은 `sm` 이상) · 첫 화면 퀴즈 카드 1열・보기 버튼 `w-full` · 역설 카드 `sm:grid-cols-[7.5rem_minmax(0,1fr)]`・분수 칩 `sm:basis-[calc(50%-…)] xl:basis-[calc(25%-…)]` · 실험실 `lg:grid-cols-[minmax(0,1.04fr)_minmax(0,0.96fr)]` · 교차 발견 `sm:grid-cols-2` · 본문 `overflow-wrap: anywhere; word-break: keep-all`(`src/app/globals.css`).
- **검증 기록 (Playwright E2E v8.1, `projects/genrank-geo-rx-research/e2e5.mjs` → `e2e5_out.json`)**: 390×844 모바일에서 `mobileOverflowHome 0` · `mobileOverflowReveal 0` · `mobileOverflowAnomaly 0` · `mobileFullOverflow 0` · `mobileQuizAboveFold true`(카드 top 320px・마지막 보기 bottom 707px) · `mobileOptionsTouch true` · `nextActionBar true` · `drawerOpenByDefault true` · `drawerToggleCloses true` · 콘솔 에러 0.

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
