# 내 원룸에 진짜 들어가? — AI 추천 가전·가구 2D 도면 간섭 판정기

**AI가 추천한 냉장고·세탁기·공기청정기·로봇청소기·매트리스·TV를 내 원룸 실제 치수와 현관문 위치·여는 방향에 놓아, 문 열림 90° 간섭 · 60cm 통로 · 창문/콘센트 가림을 10초 만에 2D 도면으로 판정하는 도구입니다.** (GenRank 개발·영상 공모전 2027 · 참가번호 0197)

**누가·언제**: 첫 자취·이사를 앞둔 20대가 결제 직전 밤, AI 추천 가전·가구가 “내 방 문을 열면 부딪히지 않는지”를 도면에서 확인하고 PNG·공유 링크·실측 체크리스트·.ics 리마인더까지 바로 저장할 때 씁니다.

```bash
npm install
npm run dev
# → http://localhost:3000 (GENRANK_API_KEY 없으면 2026-52주 실측 스냅샷으로 동작)
```

| GenRank API v2 경로 | 이 앱에서의 쓰임 |
| --- | --- |
| `GET /categories/{key}/rankings?language=ko&limit=50` | 대형 가전·공기청정·청소기·가구·매트리스·TV·소형 주방가전·커피머신 8개 카테고리의 실제 AI 추천 항목 16개(이름·순위·점수·전주 순위·측정 주차)를 팔레트로 실시간 호출. 5분 TTL 캐시 + 새 주차 자동 갱신 + 실패 시 실측 스냅샷 폴백 |
| (화면 링크·출처) `https://www.genrank.com/ko-kr/e/{slug}` · `/ko-kr/c/{key}` | 첫 HTML에 항목 16개 + 카테고리 8개 원문 링크를 그대로 노출. 화면 상단·팔레트·판정 바·푸터·항목 카드마다 **출처: GenRank.com** 문구 표시 |

**실캡처 (실배포 `https://genrank-geo-rx.vercel.app`)** · 모바일 `390×844` [첫 화면](https://genrank-geo-rx.vercel.app/screenshots/v13-mobile-first.png) · [간섭: 불가](https://genrank-geo-rx.vercel.app/screenshots/v13-mobile-interference.png) / 데스크톱 `1440×900` [첫 화면](https://genrank-geo-rx.vercel.app/screenshots/v13-desktop-first.png) · [간섭: 불가](https://genrank-geo-rx.vercel.app/screenshots/v13-desktop-interference.png)

**주소 예시**: `/` · 방 프리셋 [`/room/5pyeong`](https://genrank-geo-rx.vercel.app/room/5pyeong) `/room/6pyeong` `/room/7p5pyeong` · 카테고리 [`/palette/products-home-appliances-major`](https://genrank-geo-rx.vercel.app/palette/products-home-appliances-major) · 항목 [`/item/products-home-appliances-major/lg-b182w13`](https://genrank-geo-rx.vercel.app/item/products-home-appliances-major/lg-b182w13) (16개) · 동적 OG `/api/og?layout=item&...`

---

## 무엇을 어떻게 판정하나 (순수 기하 계산)

1. **방 설정** — 프리셋 5평 원룸 `300×480cm` · 6평 `340×520cm` · 7.5평 투룸형 `400×550cm` 또는 가로·세로 직접 입력(150~1000cm). 현관문 벽(위/아래/왼쪽/오른쪽)·위치 슬라이더·여는 방향(안쪽/바깥쪽)·경첩(왼쪽/오른쪽) 90cm, 창문·콘센트 위치.
2. **GenRank AI 추천 팔레트** — `GenRank API v2 /categories/{key}/rankings?language=ko` 실측 응답의 항목(예: 대형 가전 `LG B182W13` 13위 · `LG 트롬 오브제컬렉션 워시콤보` 11위, 매트리스 `지누스 그린티 메모리폼 매트리스` 12위, TV `LG 스탠바이미 2` 3위 …)을 칩으로 누르면 도면에 놓입니다.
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
   - **이사·배송일 실측 리마인더 `.ics`** — 날짜 선택(기본 +7일 오전 10:00 KST), `VALARM TRIGGER:-PT30M`
   - **배치 저장(localStorage)** — `☆ 이 배치 저장`으로 최대 5개 저장, 다시 열었을 때 `불러오기`/`삭제` (재방문 이유)

## 대표 규격의 출처 (투명성)

각 항목의 `가로×깊이×높이 cm` · 전면 여유 · 배면 여유는 **제조사 공식 스펙**을 기반으로 하며, 카드·도면에 출처를 표기합니다. 예:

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

모델·사이즈별 치수는 다를 수 있어 도면에서 cm 단위로 직접 수정할 수 있고, 앱 어디에도 “실제 모델 구매 전 치수 확인 필요” 라벨을 표시합니다. **순위·점수·측정 주차·항목명은 전부 GenRank API v2 실제 응답에서만 가져옵니다(하드코딩 없음).**

## 구조

| 경로 | 역할 |
| --- | --- |
| `src/lib/catalog-specs.ts` | 16개 항목 대표 규격·여유·출처, 방 프리셋, URL 헬퍼(클라이언트 공용) |
| `src/lib/catalog.ts` | GenRank API v2 실시간 호출 + 5분 TTL 메모리 캐시 + 실패 시 `src/data/catalog-snapshot.json` 폴백 + 상태·안내 문구 |
| `src/lib/geometry.ts` | AABB 겹침, 문 90° 부채꼴 간섭, 통로 BFS, 창문/콘센트/전면/배면/점유율 판정 |
| `src/lib/room-state.ts` | 공유 URL 인코딩/디코딩, 체크리스트 텍스트, `.ics`, PNG 래스터화, 클립보드 |
| `src/components/RoomCanvas.tsx` | SVG 제도 도면(모눈·벽·문 열림 호·창문·콘센트·물건·해칭·치수선·판정 도장) + 포인터 드래그 |
| `src/components/RoomApp.tsx` | 상태·복원·팔레트·편집기·판정 바·바로 할 일 4종 |
| `src/app/page.tsx` | 홈(첫 HTML에 GenRank 항목 16 + 카테고리 8 링크, og-v13.png 절대 URL) |
| `src/app/room/[preset]/page.tsx` | 방 프리셋 3개 — 고유 `title`·`description`·`og:image`(`/api/og?layout=room`) |
| `src/app/palette/[category]/page.tsx` | 카테고리 8개 — 고유 metadata + `/api/og?layout=palette` |
| `src/app/item/[category]/[slug]/page.tsx` | 항목 16개 — 고유 metadata + `/api/og?layout=item`, 해당 물건이 미리 놓인 도면 |
| `src/app/api/og/route.tsx` | `next/og` ImageResponse 1200×630 (홈·방·카테고리·항목 레이아웃) |
| `src/data/catalog-snapshot.json` | GenRank API v2 실측 프로브(2026-52주, `projects/genrank-geo-rx-research/v13-api-probe.json`)에서 추린 스냅샷 |

## 데이터·안정성

- `GENRANK_API_KEY` 는 `process.env.GENRANK_API_KEY` 로 서버에서만 읽습니다. 클라이언트 번들·HTML·로그·저장소에 노출하지 않습니다(.env.example 참고).
- 8개 카테고리 호출은 각각 2.6초 타임아웃, 실패·429·지연 시 해당 카테고리만 스냅샷 폴백하고 `data-testid="api-notice"` 로 화면에 안내합니다. `ROOM_CATALOG_MODE=snapshot` 으로 API 없이도 전체 기능이 동작합니다.
- 빈 결과(놓은 물건 0개)에서도 판정 바·팔레트·체크리스트가 정상 동작하며, 없는 주소는 404(`not-found.tsx`), 렌더 오류는 `error.tsx` 안내 화면을 보여 줍니다.
- 과거 v1~v12 주소(`/bubble/*`, `/c/*`, `/play/*` 등)는 `next.config.ts` 에서 `/` 로 307 리다이렉트합니다.

## 검증 (2026-12-23)

| 스크립트 | 결과 |
| --- | --- |
| `npx tsc --noEmit` · `npm run lint` · `npm run build` | ✓ (정적/부분 프리렌더 45경로) |
| `projects/genrank-geo-rx-research/verify13.mjs` | **167/167 ✓** — SSR 링크 16+8 · **출처: GenRank.com** 3곳 이상 · 임베드 캡처 4장 · 배치 저장 UI · og:image 절대 URL · 방 3·카테고리 8·항목 16 페이지 고유 metadata · 실시간/스냅샷/잘못된 키 폴백 (`verify13_out.json`) |
| `projects/genrank-geo-rx-research/e2e13.mjs` | **74/74 ✓** — 390×844 오버플로 0 · 콘솔 에러 0 · 드래그·회전·치수 수정·문 열림 간섭·통로 경고·창문/콘센트 경고·공유 URL 복원·**배치 저장(localStorage) 후 새로고침 유지·불러오기**·PNG/체크리스트/.ics 다운로드 (`e2e13_out.json`) |
| `projects/genrank-geo-rx-research/livecheck13.mjs` | **43/43 ✓** — 실배포 라이브 검증(실시간 API 8/8 · 출처 표기 3곳+ · 임베드 캡처 4장 · 배치 저장 UI · OG · 27개 주소 200 · 홈 134,553B) (`v13/livecheck13_out.json`) |

## 캡처 목록

- `public/screenshots/v13-desktop-first.png` — 1440×900 첫 화면(통과: 입주 가능 · 최소 통로 90cm · 점유율 20.2%)
- `public/screenshots/v13-mobile-first.png` — 390×844 첫 화면
- `public/screenshots/v13-desktop-interference.png` · `v13-mobile-interference.png` — 매트리스를 현관문 90° 열림 부채꼴 위로 끌었을 때(불가: 간섭 발생 · 적색 해칭)
- `public/og-v13.png` — 홈·기본 OG 이미지 1200×630 (제도 도면 스타일)
- `public/screenshots/v13-live-desktop.png` · `v13-live-mobile.png` — 실배포 라이브 캡처(2026-12-23, GenRank API v2 실시간 8/8 · 통과: 입주 가능 · 최소 통로 90cm)
- 홈 HTML 하단 `실제 화면 캡처 — 모바일 390×844 · 데스크톱 1440×900` 섹션에 위 4장이 `<img>`로 직접 임베드됩니다(출처: GenRank.com).
