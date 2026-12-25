# door-check v4 화면 폭 실측 기록 (docs/phone.md)

측정 시각: **2026-12-25 11:06 KST** · 도구: Playwright(Chromium headless) · 스크립트: `scripts/measure-phone.mjs`
대상: **운영 배포** `https://genrank-geo-rx.vercel.app` — Vercel Production, `main` 커밋 `b04aefd` · 웹폰트 로드 후(networkidle + 600ms) 측정

## 1. 폭별 가로 오버플로 실측표 — 홈 `/`

| 뷰포트 | 가로 오버플로(px) | h1 글자(px) | 부제(px) | 본문 / 행간 | 최소 컨트롤 높이(px) | 44px 미만 컨트롤 | 컨트롤 수 |
|---:|---:|---:|---:|---|---:|---:|---:|
| 320×720 | **0** | 33.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 360×780 | **0** | 33.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 390×844 (모바일 기준) | **0** | 33.54 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 414×896 | **0** | 35.6 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 768×1024 | **0** | 56.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 1024×768 | **0** | 56.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 1280×800 | **0** | 56.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |
| 1440×900 (데스크톱 기준) | **0** | 56.0 | 17 | 16px / 24.8px | 44 | 0 | 54 |

- 가로 오버플로 = `document.documentElement.scrollWidth − window.innerWidth`. **8개 폭 모두 0px**.
- 터치 타깃 = 보이는 `button` · `input[type=search|number]` · `.chip` · `.card-modal-actions a` · `label.chk`의 높이. **전부 44px 이상**(44px 미만 0개). 주요 CTA(반입 확인 카드·공유 링크·메모 복사)는 48px.
- 하위 페이지(390×844): `/p/lg-b182w13` 0px · `/category/products-home-appliances-major` 0px · `/q/home-appliances-major-best-washing-machine` 0px · `/audit` 0px.
- 운영 페이지 콘솔 에러 **0건**.

## 2. 첫 화면(above the fold) 노출 실측

화면 좌표는 뷰포트 기준 top–bottom(px), "노출"은 뷰포트 높이 안에 완전히 들어오는지.

| 요소 | 390×844 | 첫 화면 | 1440×900 | 첫 화면 |
|---|---|---|---|---|
| 콘셉트 한 줄 + h1 `기사님이 그냥 돌아갔습니다` | 65–102 | 예 | 91–215 | 예 |
| 평면도 `#plan` (SVG) | 148–495 | 예 | 34–574 | 예 |
| 판정 박스 `#verdict` (`방문에서 1cm 걸려요`) | 509–696 | 예 | 261–405 | 예 |
| 판정 바 AI 답변 줄 (실시간 응답 · `2026-52주 · 실시간 API 응답`) | 710–773 | 예 | 419–482 | 예 |
| `기사님께 보낼 반입 확인 카드 (PNG)` 버튼 `#share-card` | 787–835 | 예 | 496–544 | 예 |
| 실시간 누락률 카드 `[data-testid="live-card"]` | 913–1442 | 아니오(스크롤 1회) | 608–982 | 예 — 제목 656–694 |

- **390×844**: 콘셉트 한 줄 → 제목 → 평면도 → 판정 → 실시간 AI 답변 줄 → 반입 확인 카드 버튼까지 **한 화면에** 들어옵니다. `AI 답변 누락률 카드`는 판정 바로 아래(스크롤 한 번).
- **1440×900**: 2단 배치(왼쪽 평면도 34–574, 오른쪽 제목·판정·AI 줄·CTA)로 판정과 CTA, 누락률 카드 제목까지 첫 화면에 보입니다.
- 390×844에서 `공유 링크 복사` 보조 버튼은 카드 버튼 아래 줄(첫 화면 경계 844px 밖)에 있어도 카드 버튼으로 같은 목적(카드 안에 공유 링크 복사)을 바로 쓸 수 있습니다.

## 3. 글꼴·여백 기준

- 본문 16px / 1.55(24.8px) · 부제 17px · h1 `clamp(33px, 8.6vw, 56px)`(390px에서 33.54px, 768px 이상 56px) · h2 28px · 카드 제목 `clamp(24px, 5.4vw, 34px)`
- 글꼴: 제목 `Do Hyeon`(400) · 본문 `Gothic A1`(400/600/800), Google Fonts `display=swap`
- 레이아웃: `.wrap` 최대 1160px · 좌우 여백 18px → 390px에서 콘텐츠 폭 **354px** · 카드 모서리 4px · 간격 8px 눈금
- 버튼·입력 최소 높이 **44px**, 주요 CTA **48px**, 숫자 입력 ± 버튼 44×44px
- 색: 파랑 `#1557d6` · 먹 `#10131c` · 흰 `#ffffff` · 걸림 `#ff4a2e` · 통과/카드 초록 `#0f766e` · 실시간 카드 배경 `#eef3ff`
- 카드 그림자·그라데이션·이모지 아이콘 없음(도형·테두리·굵기로만 구분)

## 4. 색 대비 (WCAG AA 4.5:1)

| 용도 | 전경 | 배경 | 대비 | 판정 |
|---|---|---|---:|---|
| 본문 먹색 / 흰 배경 | `#10131c` | `#ffffff` | 18.55:1 | AA 통과 |
| 흰 글자 / 파랑 헤더 | `#ffffff` | `#1557d6` | 6.24:1 | AA 통과 |
| 걸림 판정 글자 / 주황빨강 | `#1a0500` | `#ff4a2e` | 5.88:1 | AA 통과 |
| 통과 카드 글자 / 초록 | `#ffffff` | `#0f766e` | 5.47:1 | AA 통과 |
| 보조 설명 / 흰 배경 | `#5f5e58` | `#ffffff` | 6.50:1 | AA 통과 |
| 실시간 카드 보조 / 연파랑 | `#5f5e58` | `#eef3ff` | 5.85:1 | AA 통과 |
| 실시간 카드 강조 / 연파랑 | `#1557d6` | `#eef3ff` | 5.61:1 | AA 통과 |
| 모자람·누락 강조 / 흰 배경 | `#c42a10` | `#ffffff` | 5.70:1 | AA 통과 |
| 누락 강조 / 실시간 카드 배경 | `#c42a10` | `#eef3ff` | 5.13:1 | AA 통과 |
| 어두운 버튼 글자 | `#ffffff` | `#10131c` | 18.55:1 | AA 통과 |
| 메모 카드 글자 / 황토 | `#241503` | `#dba868` | 8.29:1 | AA 통과 |

## 5. 상태별 화면 (빈 결과 · 로딩 · 오류 · 공유 카드)

| 상태 | 만드는 방법 | 화면 문구(요지) | 스크린샷 |
|---|---|---|---|
| 검색 결과 0건 | `#item-search`에 `없는제품` 입력 | “'없는제품'에 맞는 제품이 없어요. 다른 말로 찾아보거나 [직접 입력]으로…” + `검색 지우기` | `docs/screenshots/v4-mobile-390-search-empty.png` |
| 후보 비교함 | 제품 3개를 `이 제품 비교함에 담기`로 담음 | 후보 카드마다 `방문에서 1cm 걸려요 — …` / `방까지 들어가요 — …` + 이번 주 AI 답변 수 + `이 제품으로 보기` / `빼기` | `v4-mobile-390-basket.png` · `v4-desktop-1440-basket.png` |
| 비교함 가득 참 | 4번째 제품을 담으려 할 때 | “비교함은 최대 3개까지 담을 수 있어요. 하나를 빼고 다시 담아 주세요.” | E2E `basket-full-msg` 확인 |
| 기사님께 보낼 반입 확인 카드 | `기사님께 보낼 반입 확인 카드 (PNG)` 클릭 | 1080×1350 PNG 미리보기 + `PNG로 저장` · `공유 링크 복사` · `닫기` | `v4-mobile-390-card-modal.png` · `v4-desktop-1440-card-modal.png` · 카드 PNG `v4-share-card-mobile.png` · `v4-share-card-desktop.png` |
| 실시간 API 오류 | 모의 GenRank API 503 | “실시간 API 응답을 불러오지 못했습니다 · 숫자를 지어내지 않습니다 · 마지막 저장본 측정 주 **2026-52주 (2026-12-21 기준)**” + `다시 불러오기` + GenRank.com 링크 | `v4-mobile-390-live-error.png` |
| 실시간 응답 빈 결과 | 모의 API가 `results: []` | “이번 주 GenRank 응답이 아직 비어 있어요 … 저장본 측정 주 기준으로 화면은 그대로 동작해요.” | `v4-mobile-390-live-empty.png` |
| 느린 응답(로딩) | 모의 API 1.6초 지연 | 스켈레톤 + “GenRank API 응답을 불러오는 중…” | `v4-mobile-390-live-skeleton.png` |

※ 오류 · 빈 응답 · 스켈레톤 3장은 **같은 `b04aefd` 빌드**를 로컬 모의 GenRank API(`GENRANK_API_BASE`)로 돌려 390×844에서 캡처했습니다. 같은 빌드에서 API가 실패한 채로 빌드하면 SSR HTML도 오류 상태(`data-state="error"`, 가짜 숫자 0건, 저장본 측정 주 표시)로 렌더되는 것을 확인했습니다.

## 6. 스크린샷 목록 (`docs/screenshots/`, 모두 운영 `https://genrank-geo-rx.vercel.app` 캡처)

| 파일 | 내용 |
|---|---|
| `v4-mobile-390-home.png` | 390×844 첫 화면(제목·평면도·판정·실시간 AI 줄·카드 CTA) |
| `v4-mobile-390-home-full.png` | 390×844 전체 페이지(누락률 카드·검색·비교함·메모·데이터 섹션·푸터) |
| `v4-mobile-390-basket.png` | 390×844 후보 가전 비교함 3개 |
| `v4-mobile-390-card-modal.png` | 390×844 반입 확인 카드 미리보기 모달 |
| `v4-share-card-mobile.png` | 1080×1350 반입 확인 카드 PNG(모바일에서 내려받은 파일) |
| `v4-mobile-390-search-empty.png` | 390×844 검색 빈 결과 안내 |
| `v4-mobile-390-product.png` | 390×844 제품 페이지 `/p/lg-b182w13` |
| `v4-mobile-390-audit.png` | 390×844 `/audit` 실측 분석표 |
| `v4-desktop-1440-home.png` | 1440×900 첫 화면(2단 배치 + 누락률 카드 제목) |
| `v4-desktop-1440-home-full.png` | 1440×900 전체 페이지 |
| `v4-desktop-1440-basket.png` | 1440×900 비교함 3열 |
| `v4-desktop-1440-card-modal.png` | 1440×900 카드 미리보기 |
| `v4-share-card-desktop.png` | 1080×1350 반입 확인 카드 PNG(데스크톱에서 내려받은 파일) |
| `v4-mobile-390-live-error.png` | 실시간 API 오류 + 재시도(모의 503) |
| `v4-mobile-390-live-empty.png` | 실시간 API 빈 응답 안내(모의 빈 배열) |
| `v4-mobile-390-live-skeleton.png` | 느린 응답 스켈레톤(모의 1.6초 지연) |

## 7. E2E 검증 요약 (Playwright, 프로덕션 빌드 + 모의 GenRank API)

- **116 / 116 통과** — main 93/93 · API 오류 12/12 · 빈 응답 6/6 · 느린 응답 5/5
- 검증 항목: 실시간 카드(`72편 중 반입 치수 말한 답변 4편 → 68편(94.4%) 누락`), 판정 바 AI 줄 실시간(`이번 주 AI 답변 6편 중 0편 · 측정 주 2026-52주 · 실시간 API 응답 · 4주 저장본 25편 중 1편`), 1클릭 해결(방문 문짝 떼기 → `겨우 통과해요`), 저장 복원·저장 초기화, 검색 빈 결과, 비교함 최대 3개·가득 참 안내·저장·비교 판정·제거, 공유 링크 클립보드, 공유 카드 PNG(1080×1350 · 20KB 초과 · `door-check-card.png`), 다음 측정 주 `.ics`(`DTSTART:20261228T000000Z`), URL 쿼리 복원(`?e=80&h=90&r=75&p=6&i=fridge`), `/api/live` JSON(키·원문 비노출), 하위 페이지 4종, 폭 320~1440 오버플로 0, 콘솔 에러 0.
- `npx tsc --noEmit` 통과 · `npm run lint` 0 errors(경고 1: 기존 Google Fonts `<link>` 경고) · `npm run build` 성공.

## 8. 재현 방법

```bash
cd projects/genrank-geo-rx
BASE=https://genrank-geo-rx.vercel.app \
PLAYWRIGHT_MODULE=/workspace/.tools/pw/node_modules/playwright/index.mjs \
OUT=docs/screenshots WORK=/workspace/work/door-v4 \
/workspace/.tools/node22/bin/node scripts/measure-phone.mjs
```

(일반 환경에서는 `npm i -D playwright && npx playwright install chromium` 후 `PLAYWRIGHT_MODULE` 없이 `node scripts/measure-phone.mjs`.)
모의 GenRank API 세트(모드 `normal/fail/empty/slow`)와 E2E 스크립트는 작업 기록 `work/door-v4/`(`mock_genrank_v4.py` · `e2e15.mjs` · `run_phase.sh`)에 있습니다.
