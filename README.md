# 내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기 + GenRank 데이터 발굴

**AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수와 현관문 위치·여는 방향에 놓아, 문 열림 90° 간섭 · 60cm 통로 · 창문/콘센트 가림을 10초 만에 2D 도면으로 판정하는 도구입니다.** (GenRank 개발·영상 공모전 2027 · 참가번호 0197)

**v13.2 — GenRank 데이터 발굴**: GenRank API v2 응답의 **순위·점수·전주 순위(previous_rank)·카테고리 1위 격차·AI 6곳 모델별 언급(matrix, 최근 4주)**만으로 “AI 추천 순위와 공간 적합성의 역설”을 계산해 첫 화면에 실측 숫자로 보여 주고, 같은 카테고리에서 이 방에 **통과**하는 대체 모델을 **1클릭 교체**, 저장한 방의 **주차별 순위 변동 배지**로 매주 재방문 루프를 만듭니다.

**누가·언제**: 첫 자취·이사를 앞둔 20대가 결제 직전 밤, AI 추천 가전·가구가 “내 방 문을 열면 부딪히지 않는지”를 도면에서 확인하고 PNG·공유 링크·실측 체크리스트·.ics 리마인더·1클릭 대체 모델까지 바로 저장할 때 씁니다.

```bash
npm install
npm run dev
# → http://localhost:3000 (GENRANK_API_KEY 없으면 2026-52주 실측 스냅샷으로 동작)
```

| GenRank API v2 경로 | 이 앱에서의 쓰임 |
| --- | --- |
| `GET /categories/{key}/rankings?language=ko&limit=50` | 8개 카테고리의 실제 AI 추천 항목 16개(이름·순위·점수·전주 순위 `previous_rank`·측정 주차 `week_start`·`previous_week`) + 카테고리 1위·상위 50개 주간 변동(movers)을 실시간 호출. 5분 TTL 캐시 + 새 주차 자동 갱신 + 실패 시 실측 스냅샷 폴백 |
| `GET /categories/{key}/matrix?language=ko&limit=50` | 최근 4주 AI 6곳(GPT-6 Luna·Naver AI Briefing·Claude Haiku 5.5·Gemini 3.5 Flash-Lite·Google AI Overviews·Naver AI Tab) 모델별 `mentions`/`trials` — 같은 모델을 두고도 AI 모델마다 언급 횟수가 얼마나 다른지(편차)를 실시간 계산 |
| (화면 링크·출처) `https://www.genrank.com/ko-kr/e/{slug}` · `/ko-kr/c/{key}` | 첫 HTML에 항목 16개 + 카테고리 8개 원문 링크를 그대로 노출. 화면 상단·발굴 카드·판정 바·팔레트·푸터·항목 카드마다 **출처: GenRank.com** 문구 표시 |

**실캡처 (실배포 `https://genrank-geo-rx.vercel.app`)** · 모바일 `390×844` 3장: [① 초기(통과)](https://genrank-geo-rx.vercel.app/screenshots/v132-mobile-first.png) · [② 간섭 발생(불가)](https://genrank-geo-rx.vercel.app/screenshots/v132-mobile-interference.png) · [③ 대체 모델 제안](https://genrank-geo-rx.vercel.app/screenshots/v132-mobile-alternative.png) / 데스크톱 `1280×800` 2장: [④ 초기(통과)](https://genrank-geo-rx.vercel.app/screenshots/v132-desktop-first.png) · [⑤ 대체 모델 제안](https://genrank-geo-rx.vercel.app/screenshots/v132-desktop-alternative.png)

**주소 예시**: `/` · 방 프리셋 [`/room/5pyeong`](https://genrank-geo-rx.vercel.app/room/5pyeong) `/room/6pyeong` `/room/7p5pyeong` · 카테고리 [`/palette/products-home-appliances-major`](https://genrank-geo-rx.vercel.app/palette/products-home-appliances-major) · 항목 [`/item/products-home-appliances-major/lg-b182w13`](https://genrank-geo-rx.vercel.app/item/products-home-appliances-major/lg-b182w13) (16개) · 동적 OG `/api/og?layout=item&...`

---

## GenRank 데이터 발굴 — AI 추천 순위 × 원룸 공간 적합성의 역설

첫 화면 상단 **핵심 발견 1줄(`GenRank 발견`)** 과 **데이터 발굴 카드**는 모두 첫 HTML(SSR)에 실측 숫자로 들어가고, 도면에서 물건을 옮기거나 대체 모델로 바꿀 때마다 실시간으로 다시 계산됩니다.

1. **AI가 가장 먼저 추천하지만 이 원룸에서 막히는 모델** — 방에 놓인 항목 중 GenRank 순위가 가장 높은(번호가 작은) 물건이 `불가`/`주의`면, 어느 기하 조건이 몇 cm 부족한지 계산합니다. 예(5평 기본 배치에서 매트리스를 현관문 부채꼴 위로 끌었을 때): *“AI가 가장 먼저 추천하지만 이 원룸에서 막히는 모델: 지누스 그린티 메모리폼 매트리스 (GenRank #12 · 배치 여유 −90cm)”* — 현관문 90° 열림 반경 90cm와 겹침, 전면 여유 부족 `frontClear − 실제 확보 cm`, 배면 `backClear − 실제 cm`, 물건 겹침을 기하로 계산합니다.
2. **원룸 안전 통과 최고 AI 추천 대안 — 1클릭 `대체 모델로 바꾸기`** — `불가`/`주의`가 뜬 물건과 같은 카테고리(2개 항목 중 나머지)에서 GenRank 순위가 더 높거나 유사하면서 **실제 가로×깊이+전면여유 기준 이 방에 `통과: 입주 가능`이 되는 대체 모델**을 찾아, 순위 차이와 전주 대비 변동을 함께 제시하고 1클릭으로 교체·통과 자리 자동 배치합니다. 예: *위닉스 타워 프라임 플러스 #12(전주 대비 −1계단) → LG 퓨리케어 360° 플러스 AS305DWWA #10(전주 대비 +3계단) · #12 → #10(순위 2계단 높음 · 전주 대비 +3계단) · 이 방에 통과.*
3. **카테고리 1위 vs 내 배치 항목** — 같은 카테고리·같은 주차의 점수만 비교: *대형 가전 1위 LG전자 112.6점 vs 이 방의 LG 트롬 오브제컬렉션 워시콤보 11위 30점 — 82.6점 차(1위의 27%)*. (합성 아님 — `rankings`의 `score`를 1위 행과 내 항목 행에서 그대로 비교)
4. **최근 1주(previous_week → week_start) AI 추천 변동** — `previous_rank`와 `rank`로 계산: *↑ 지누스 그린티 메모리폼 매트리스 16→12위 (+4) · ↓ LG 트롬 오브제컬렉션 워시콤보 8→11위 (−3) · 1주 최대 변동: 대형 가전 LG 디오스 오브제 컬렉션 168→16위 (+152)*.
5. **AI 6곳 모델별 언급 편차(최근 4주, matrix)** — 같은 모델을 두고도 AI 모델마다 언급한 횟수가 다릅니다: *지누스 그린티 메모리폼 매트리스 — Gemini 3.5 Flash-Lite 6/32회 vs GPT-6 Luna 0/32회 언급 · AI 6곳 편차 6회(총 10/192회, 2026-11-29~2026-12-20)*. 방에 놓인 항목 우선으로 최대 편차 항목을 고릅니다.
6. **이 방에 들어가는 AI 추천 비율(SSR 실측)** — 5평·6평·7.5평 프리셋 기본 배치 3개 위에 16개 항목을 하나씩 실제로 놓아 `통과: 입주 가능`이 되는 수: *5평 300×480cm 16개 중 15개 통과(94%) · 6평 340×520cm 16개 중 16개 통과(100%) · 7.5평 투룸형 400×550cm 16개 중 16개 통과(100%)*.

> **출처 분리**: 순위·점수·전주 순위·AI 모델별 언급 수·1위 격차는 **GenRank API v2 실측 응답**에서만 계산합니다(응답에 없는 `prev_rank`/`rank_delta` 같은 필드는 쓰지 않고, 실제 `previous_rank`에서 `previous_rank − rank`를 계산). 대표 규격(가로×깊이×높이·전면/배면 여유)은 홈의 **치수 출처 표**에 제조사 공식 스펙 기준으로 분리 표기하며, 배치 여유 −cm는 그 치수로 순수 기하 계산한 값입니다.

## 재방문 루프 — 입주·구매 전 매주 확인

- 상단 1줄 **재방문 체크 바**: `2026-52주 · 다음 2026-53주 (2026-12-28 기준) D-5` + `이 방 기억하기` 1클릭(내 방 크기 + 현재 주차 + 배치 가전 순위를 `localStorage`에 저장).
- 저장한 방이 있으면 재방문 시 자동 배지: **`저장한 5평 원룸 · 지난 방문(2026-52주) 대비 배치 가전 AI 순위 변동 N건 (순계 ±N계단)`** — 저장 시점 순위와 현재 `rankings`의 `rank`를 실제로 비교해 변동 항목과 `이름 old→new위(±Δ)`를 보여 줍니다.
- 판정 바 바로 아래 **1클릭 흐름 4종**: `대체 모델`(대안 개수 배지) · `실측 체크리스트` · `도면 PNG` · `공유 링크`.
- **.ics 리마인더**: 이사 전 D-7 실측 리마인더 + **매주 월요일 새 GenRank 주차 확인용 `.ics`**(다음 측정 기준일 월요일 10:00 KST, `TRIGGER:-PT30M`).

## 무엇을 어떻게 판정하나 (순수 기하 계산)

1. **방 설정** — 프리셋 5평 원룸 `300×480cm` · 6평 `340×520cm` · 7.5평 투룸형 `400×550cm` 또는 가로·세로 직접 입력(150~1000cm). 현관문 벽(위/아래/왼쪽/오른쪽)·위치 슬라이더·여는 방향(안쪽/바깥쪽)·경첩(왼쪽/오른쪽) 90cm, 창문·콘센트 위치.
2. **GenRank AI 추천 팔레트** — `GenRank API v2 /categories/{key}/rankings?language=ko&limit=50` 실측 응답의 항목(예: 대형 가전 `LG B182W13` 13위 · `LG 트롬 오브제컬렉션 워시콤보` 11위, 매트리스 `지누스 그린티 메모리폼 매트리스` 12위, TV `LG 스탠바이미 2` 3위 …)을 칩으로 누르면 도면에 놓입니다.
3. **물리 간섭 엔진 (`src/lib/geometry.ts`, 순수 기하)**
   - 물체-물체 AABB 겹침 면적과 적색 해칭
   - 현관문 90° 열림 부채꼴(사분원: 경첩 중심·반지름=문 폭) × 물체 사각형 간섭 (모서리·호 표본·반지름 변·경첩점 검사)
   - 현관 안쪽 시작점 → 방 중앙 100×100cm 박스까지 “점유물·벽으로부터의 거리(clearance)” 격자 5cm 위 최대 여유 경로(BFS) → 최소 통로 폭 `2×clearance`(현관문 폭 상한). 60cm 미만이면 경고
   - 창문 앞 30cm 밴드 가림 · 콘센트 주변 14cm 가림
   - 전면 개폐 여유(냉장고 문 열림 55cm · 세탁건조기 도어 58cm · 로봇청소기 도크 진입 60cm · 의자 앉고 일어남 30cm) 구역 ∩ 다른 물건/벽
   - 배면 방열·흡기 여유(5cm/10cm) 벽면 거리 부족
   - 바닥 점유율(%) — 45% 초과 시 경고
4. **판정 도장** — `통과: 입주 가능` / `주의: 통로 좁음` / `불가: 간섭 발생`. 도면 안과 판정 바에 동시에 표시.
5. **조작** — 도면의 물건을 포인터(마우스·터치)로 끌어 이동(5cm 스냅), 선택 물건의 `↻ 90° 회전`(footprint 스왑·정면 방향 회전), 가로/세로 cm 직접 수정, `치수 초기화`, `방에서 빼기`, 팔레트에서 `＋ 놓기`/`놓임 ✓`.
6. **판정 후 바로 할 일 4종**
   - **도면 PNG 다운로드** — 라이브 SVG(판정 도장·치수선·치수 표기 포함)를 1400px PNG로 래스터화
   - **도면 공유 링크** — `?w=&h=&dw=&dp=&dW=&ds=&dh=&win=&wp=&ww=&out=&op=&i=slug,x,y,rot,w,d;...` 로 방·문·창문·콘센트·물건 배치를 통째로 복원
   - **구매 전 실측 체크리스트 복사** — 현관문 통과 폭·엘리베이터/계단 회전 반경·콘센트·배면 여유·문 90° 확인을 현재 배치 값으로 붙여 넣기
   - **이사·배송일 실측 리마인더 `.ics`** — 날짜 선택(기본 +7일 오전 10:00 KST), `VALARM TRIGGER:-PT30M` + 매주 월요일 확인용 `.ics`
   - **배치 저장(localStorage)** — `☆ 이 배치 저장`으로 최대 5개 저장(주차·순위 스냅숏 포함), 다시 열었을 때 `불러오기`/`삭제` + 재방문 주차 비교 배지

## 대표 규격의 출처 (치수 출처 표 — 제조사 공식 스펙)

각 항목의 `가로×깊이×높이 cm` · 전면 여유 · 배면 여유는 **제조사 공식 스펙**을 기반으로 하며, 홈의 **치수 출처 표**(`data-testid="spec-source-table"`)와 카드·도면에 출처를 표기합니다. 예:

| 항목 (GenRank slug) | 대표 규격 (W×D×H) | 전면 / 배면 | 출처 |
| --- | --- | --- | --- |
| LG B182W13 (`lg-b182w13`) | 55.5×58.5×140cm | 문 열림 55cm / 방열 5cm | LG전자 공식 555×585×1,400mm |
| LG 트롬 오브제컬렉션 워시콤보 | 70×83×99cm | 도어 열림 58cm / 5cm | LG전자 FH25KA 700×830×990mm · 도어 열림 1,410mm |
| LG 퓨리케어 360° 플러스 AS305DWWA | 37.6×37.6×107.3cm | — / 흡기 10cm | LG전자 376×376×1,073mm |
| 위닉스 타워 프라임 플러스 | 39.5×39.5×80.4cm | — / 흡기 10cm | 위닉스 Ø395×804mm |
| 로보락 S10 MaxV Ultra | 44×41×47cm | 로봇 진입 60cm | Roborock 도크 440×409×470mm · 설치 깊이 100cm |
| LG전자 코드제로 A5 | 25.1×24.2×102.6cm | — | LG전자 AS520WA 본체 251×1,026×242mm |
| 시디즈 T50 2세대 | 68×60×113cm | 착석 30cm | 시디즈 공식 폭 690×깊이 580~640mm |
| 허먼밀러 에어론 (B) | 72×70×104cm | 착석 30cm | 허먼밀러 B사이즈 719×699mm |
| 지누스 그린티 메모리폼 매트리스 (싱글) | 100×200×20cm | — | 지누스 공식 두께 20cm |
| 퀵슬립 Q4 (퀸) | 150×200×29cm | — | 퀵슬립 Q4 퀸 150×200×29cm 고시 |
| LG 스탠바이미 2 | 40×40×126.5cm | — | LG전자 27LX6TPGA 스탠드 398×398mm |
| Samsung S95H OLED (65형) | 150.9×25.7×93.4cm | — / 5cm | 삼성 S95H 65형 스탠드 포함 1,509.5×256.8×933.7mm |
| 미닉스 더 플렌더 PRO | 19.5×42.2×34.1cm | — / 5cm | 미닉스 MNFD-120G 고시 195×422×341mm |
| 재원전자 버디쿡 에어프라이어 3.9L | 31.9×27.4×32.6cm | — / 열 배출 10cm | 재원전자 BD8002S 319×274×326mm |
| Breville Barista Express | 40.5×33.4×31.6cm | — / 5cm | Breville 공식 404×333×315mm |
| 네스프레소 에센자 미니 | 8.4×33×20.4cm | — / 5cm | 에센자 미니 C30 고시 84×330×204mm |

모델·사이즈별 치수는 다를 수 있어 도면에서 cm 단위로 직접 수정할 수 있고, 앱 어디에도 “실제 모델 구매 전 치수 확인 필요” 라벨을 표시합니다. **순위·점수·측정 주차·항목명·AI 모델별 언급 수는 전부 GenRank API v2 실제 응답에서만 가져옵니다(하드코딩 없음).**

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/lib/catalog-specs.ts` | 16개 항목 대표 규격·여유·출처, 방 프리셋, URL 헬퍼(클라이언트 공용) |
| `src/lib/catalog.ts` | GenRank API v2 실시간 호출(rankings + matrix) + 5분 TTL 메모리 캐시 + 실패 시 `src/data/catalog-snapshot.json` 폴백 + 1위/movers/모델별 언급/격차 계산 |
| `src/lib/discover.ts` | v13.2 데이터 발굴 순수 계산: 부족 cm(문 열림·전면/배면·겹침) · 1클릭 대체 모델 탐색 · 프리셋 3개 통과 비율 · 발견 카드 문장 |
| `src/lib/geometry.ts` | AABB 겹침, 문 90° 부채꼴 간섭, 통로 BFS, 창문/콘센트/전면/배면/점유율 판정 |
| `src/lib/room-state.ts` | 공유 URL 인코딩/디코딩, 체크리스트 텍스트, `.ics`, PNG 래스터화, 클립보드 |
| `src/components/RoomCanvas.tsx` | SVG 제도 도면(모눈·벽·문 열림 호·창문·콘센트·물건·해칭·치수선·판정 도장) + 포인터 드래그 |
| `src/components/RoomApp.tsx` | 상태·복원·재방문 바·핵심 발견 1줄·판정 바·1클릭 흐름·데이터 발굴 카드·팔레트·편집기·바로 할 일 4종 |
| `src/components/SpecSourceTable.tsx` | 「치수 출처 표」 — 제조사 공식 스펙 기준 16개 항목 표(GenRank 계산값과 분리) |
| `src/app/page.tsx` | 홈(첫 HTML에 GenRank 항목 16 + 카테고리 8 링크, og-v13.png 절대 URL, 치수 출처 표, 캡처 5장 갤러리) |
| `src/app/room/[preset]/page.tsx` | 방 프리셋 3개 — 고유 `title`·`description`·`og:image`(`/api/og?layout=room`) |
| `src/app/palette/[category]/page.tsx` | 카테고리 8개 — 고유 metadata + `/api/og?layout=palette` |
| `src/app/item/[category]/[slug]/page.tsx` | 항목 16개 — 고유 metadata + `/api/og?layout=item`, 해당 물건이 미리 놓인 도면 |
| `src/app/api/og/route.tsx` | `next/og` ImageResponse 1200×630 (홈·방·카테고리·항목 레이아웃) |
| `src/data/catalog-snapshot.json` | GenRank API v2 실측 프로브(2026-52주, `projects/genrank-geo-rx-research/v132-api-probe.json`: rankings limit=50 + matrix limit=50) 스냅샷 |

## 데이터·안정성

- `GENRANK_API_KEY` 는 `process.env.GENRANK_API_KEY` 로 서버에서만 읽습니다. 클라이언트 번들·HTML·로그·저장소에 노출하지 않습니다(.env.example 참고).
- 8개 카테고리 호출은 각각 2.6초 타임아웃, 실패·429·지연 시 해당 카테고리만 스냅샷 폴백하고 `data-testid="api-notice"` 로 화면에 안내합니다. matrix(모델별 언급) 호출이 실패해도 rankings 실시간 상태를 해치지 않습니다. `ROOM_CATALOG_MODE=snapshot` 으로 API 없이도 전체 기능이 동작합니다.
- 빈 결과(놓은 물건 0개)에서도 판정 바·팔레트·체크리스트·발견 카드가 정상 동작하며, 없는 주소는 404(`not-found.tsx`), 렌더 오류는 `error.tsx` 안내 화면을 보여 줍니다.
- 과거 v1~v12 주소(`/bubble/*`, `/c/*`, `/play/*` 등)는 `next.config.ts` 에서 `/` 로 307 리다이렉트합니다.

## 검증 (2026-12-23)

| 스크립트 | 결과 |
| --- | --- |
| `npx tsc --noEmit` · `npm run lint` · `npm run build` | ✓ (정적/부분 프리렌더 45경로 · 경고 5 = `<img>` 권장 경고만) |
| `projects/genrank-geo-rx-research/verify132.mjs` | **196/196 ✓** — SSR 링크 16+8 · **출처: GenRank.com** 3곳 이상 · 5장 캡처 임베드 · discovery-card/strip/revisit-bar/quick-actions/alt-area/치수 출처 표 · 인사이트 실측 숫자(82.6점 차·16→12위 +4·168→16위 +152·Gemini 3.5 Flash-Lite 6/32회 vs GPT-6 Luna 0/32회·5평 15/16=94%·6평 16/16=100%) · 거짓 API 필드 0 · 실시간(matrix 포함)/스냅숏/잘못된 키 폴백 (`verify132_out.json`) |
| `projects/genrank-geo-rx-research/e2e132.mjs` | **112/112 ✓** — 390×844 오버플로 0 · 콘솔 에러 0 · 첫 화면에 제목·출처·핵심 발견 1줄·도면(y 307~841 ≤ 844)·판정 도장 · **대체 모델 1클릭 교체**(위닉스 #12 → LG 퓨리케어 #10 → 통과, 데스크톱·모바일) · 저장 후 재방문 주차 변동 배지(2건·순계 +5계단: 14→13, 16→12) · 주간 .ics(`room-weekly-check-20261228.ics`) · 드래그·회전·치수 수정·공유 URL·PNG·체크리스트·.ics · 치수 출처 표 · Gallery 5장 로드 (`e2e132_out.json`) |
| `projects/genrank-geo-rx-research/livecheck132.mjs` | **57/57 ✓** — 실배포 라이브 검증(실시간 API 8/8 live · matrix 인사이트 실숫자 · 출처 표기 3곳+ · 5장 캡처 200 · OG · 27개 주소 200 · 홈 **224,644B**) (`v132/livecheck132_out.json`) · 실배포 Playwright 인터랙션에서도 위닉스 추가 → 문 앞 드래그(불가·−24.5cm) → 대체 모델 1클릭 교체 → 통과 확인 · 콘솔 에러 0 |

## 캡처 목록

- `public/screenshots/v132-mobile-first.png` — **모바일 390×844 첫 화면**: 제목 + 출처: GenRank.com + 재방문 체크 바 + 핵심 발견 1줄 + 판정 도장(통과: 입주 가능 · 최소 통로 90cm · 20.2%) + 2D 도면(하단 841px ≤ 844, 가로 스크롤 0)
- `public/screenshots/v132-mobile-interference.png` — 모바일 390×844 간섭 발생: 매트리스를 현관문 열림 부채꼴 위로 끌었을 때(불가: 간섭 발생 · 적색 해칭 · 발견 1줄 “지누스 그린티 싱글 막힘 · 배치 여유 −90cm”)
- `public/screenshots/v132-mobile-alternative.png` — 모바일 390×844 대체 모델 제안: 위닉스 타워 프라임 플러스 #12 → LG 퓨리케어 #10(전주 대비 +3계단) 1클릭 `대체 모델로 바꾸기` + 4개 인사이트 타일
- `public/screenshots/v132-desktop-first.png` — **데스크톱 1280×800 첫 화면**: 제도 도면 + 데이터 발굴 카드(① 카테고리 1위 격차 82.6점 차 · ② 1주 변동 +4/−3 · 1주 최대 +152 · ③ AI 6곳 언급 편차 · ④ 5평 15/16=94%)
- `public/screenshots/v132-desktop-alternative.png` — 데스크톱 1280×800 대체 모델 제안 상태(불가: 간섭 발생 · 1클릭 교체 버튼)
- `public/og-v13.png` — 홈·기본 OG 이미지 1200×630 (제도 도면 스타일)
- `public/screenshots/v132-live-desktop.png`(1440×900) · `v132-live-mobile.png`(390×844) — 실배포 라이브 캡처(2026-12-23, 실시간 API 8/8 live · 통과: 입주 가능 · 콘솔 에러 0)
- 홈 HTML 하단 `실제 화면 캡처 — 모바일 390×844 3장(초기 · 간섭 발생 · 대체 모델 제안) · 데스크톱 1280×800 2장` 섹션에 위 5장이 `<img>`로 직접 임베드됩니다(alt 구체화 · 출처: GenRank.com).
