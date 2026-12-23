# door-check 원문 직접 판독 기록 (2026-12-23)

- 원본: `projects/genrank-geo-rx-research/v14/answers.jsonl` — 정상 답변 3,496편 (2026-11-29~2026-12-20, 185개 질문).
- 대상: ① 기존 화면에서 `LG 트롬 워시콤보` 이름 ±200자 안에 cm/mm가 나온 6편, ② `LG B182W13` 4편, ③ 새로 추가한 냉장고·세탁기 6종의 등장 답변 전수. (당초 7종에 넣었던 `LG 오브제컬렉션 워시타워 W2421WAMR`은 3절 참고로 제외)
- 판정 기준: 이름 근처에 숫자가 있다는 사실이 아니라, **그 제품 자체의 가로·깊이·높이(cm/mm)를 말한 답변**인지 원문을 직접 읽어 판정.
- 재현: `scripts/build-door-data.py`의 `size_keys`가 이 판독에서 "포함"으로 판정한 답변 키(`week|question_slug|model_id`)다.

## 1. LG 트롬 워시콤보 — 6편 판독 (결과: 1편 포함 / 5편 제외)

| # | 답변 ID (측정 주 · 질문 · AI 모델) | 이름 근처 cm/mm 발췌 | 판정 | 근거 |
|---|---|---|---|---|
| 1 | `2026-12-20` · `home-appliances-major-best-washing-machine` · `serpapi/google-ai-overview` | … 제품을 선택하는 것이 좋습니다. - Bespoke AI 콤보 25/20kg (177.8mm LCD) - 핵심 스펙: 세탁 25kg, 건조 20kg의 대용량과 177.… <br> ….8mm LCD) - 핵심 스펙: 세탁 25kg, 건조 20kg의 대용량과 177.8mm(7형) LCD 스크린… | **제외** | 이름 근처 177.8mm는 **삼성 비스포크 AI 콤보의 LCD 화면 크기**(177.8mm(7형) LCD). 워시콤보 자체 치수 없음. |
| 2 | `2026-11-29` · `home-appliances-major-best-washing-machine` · `anthropic/claude-haiku-5.5` | … 워시타워보다 높이가 낮아 천장이 낮은 공간에도 설치 가능하다고 소개됩니다. 폭 60cm 공간이라면 LG 트롬 건조겸용 9kg… <br> …상태, 천장 높이, 벽과의 거리, 주변 가구 위치를 먼저 확인하세요. 깊이(예: 875mm)가 부담되는 모델도 있습니다. **정리하면** - 빨래가 많고 건조까지 자주 … | **제외** | 60cm는 "폭 60cm 공간이면 LG 트롬 건조겸용 9kg 소형 모델"이라는 **다른 모델 설치 공간** 예시, 875mm는 "깊이(예: 875mm)가 부담되는 모델도 있습니다"라는 **특정 모델 없는 일반 깊이** 예시. |
| 3 | `2026-11-29` · `home-appliances-major-best-washing-machine` · `openai/gpt-6-luna` | …, 트루스팀, 자동세제함을 갖췄습니다. 제품 치수는 폭 700×높이 990×깊이 885mm이고, 문을 열면 깊이가 더 필요합니다. ([lge.co.kr](https://w… | **제외(FC2521에만)** | "LG 트롬 AI 오브제컬렉션 워시콤보 **FC2521SX6C** … 제품 치수는 폭 700×높이 990×깊이 885mm" — 2026년 25/21 **FC2521** 자체 치수와 일치한다. 같은 답변이 `LG 트롬 워시콤보 FC2521`(lg-fc2521tx6c)에도 잡히므로 중복을 피해 워시콤보에서는 빼고 FC2521에만 남겼다. (사이트 도면 기준 FH25KA 700×830×990과도 깊이가 다름) |
| 4 | `2026-11-29` · `home-appliances-major-best-washing-machine` · `serpapi/google-ai-mode` | …ryer/all-in-one) — Bespoke AI 원바디 25\+20kg \(177.8mm LCD\). 삼성. 워시콤보\(세탁25kg\+건조21kg\) \+ 미니워시\(4… | **제외** | 이름 근처 177.8mm는 **삼성 비스포크 AI 원바디의 LCD 크기**. 워시콤보는 참고 영상 제목·용량만 언급. |
| 5 | `2026-11-29` · `home-appliances-major-best-washing-machine` · `serpapi/google-ai-overview` | …성 비스포크 AI 콤보 WD90H25BHW: 세탁 25kg·건조 20kg 구성에 177mm 풀터치 스크린,… | **제외** | 이름 근처 177mm는 **삼성 비스포크 AI 콤보 WD90H25BHW의 풀터치 스크린 크기**. 워시콤보 자체 치수 없음. |
| 6 | `2026-11-29` · `home-appliances-major-best-washing-machine` · `serpapi/naver-ai-mode` | …25kg + 4kg · 15kg \| 확인 필요 \| 1등급 \| 70 x 136 x 83cm \| \| 저가형 빌트인 겸용 \| 이노스 그라파이트 \| 10kg · 7kg \| 맞춤… <br> …10kg · 7kg \| 맞춤건조·열풍건조 \| 1등급 \| 595 x 637.9 x 845mm \| [1, 5, 6, 3, 4] 타워형은 세탁기와 건조기의 용량이 서로 달… | **포함** | 표에서 "LG 워시콤보 FH25WAX … 70 x 136 x 83cm" — 워시콤보 자체 가로 70·깊이 83cm(높이 136은 미니워시 포함). 도면의 700×830(가로×깊이)과 일치. |

→ 화면 값: `25편 중 6편` → **`25편 중 1편`** (바 차트·판정 줄·데이터 JSON 모두 수정). 포함으로 남은 1편은 6번(2026-11-29 네이버 AI탭 FH25WAX 70×136×83cm)이고, 3번(2026-11-29 GPT-6 Luna, FC2521SX6C 700×990×885mm)은 `LG 트롬 워시콤보 FC2521`에만 남겼다.

## 2. LG B182W13 — 4편 판독 (결과: 4편 모두 포함 — 모두 `home-appliances-major-best-refrigerator` 답변)

| # | 답변 ID (측정 주 · 질문 · AI 모델) | 이름 근처 cm/mm 발췌 | 판정 | 근거 |
|---|---|---|---|---|
| 1 | `2026-12-20` · `home-appliances-major-best-refrigerator` · `openai/gpt-6-luna` | …** \| 원룸 공간과 가격을 아끼면서 냉동실도 필요한 경우 \| 555×1,400×585mm. 최근 판매가는 약 **31만 원대**로 확인됩니다. ([lge.co.kr](h… | **포함** | 표에서 "LG B182W13, 189L … 555×1,400×585mm" — B182W13 자체 치수. |
| 2 | `2026-12-13` · `home-appliances-major-best-refrigerator` · `openai/gpt-6-luna` | …### 가장 무난한 추천: LG B182W13 — 189L\n- 냉장 143L + 냉동 46L, 크기 **가로 55.5 × 높이 140 × 깊이 58.5cm**… | **포함** | "LG B182W13 — 189L … 크기 가로 55.5 × 높이 140 × 깊이 58.5cm" — B182W13 자체 치수. |
| 3 | `2026-12-06` · `home-appliances-major-best-refrigerator` · `openai/gpt-6-luna` | …- **대안: LG B182W13 — 189L**  \n  냉장 143L·냉동 46L, 크기 **555 × 1,400 × 585mm**, 인버터 컴프레서예요.… | **포함** | "대안: LG B182W13 — 189L … 크기 555 × 1,400 × 585mm" — B182W13 자체 치수. (같은 문단의 637mm는 삼성 RT20FARL3S9, 487mm는 B124W14 치수라 제외) |
| 4 | `2026-11-29` · `home-appliances-major-best-refrigerator` · `openai/gpt-6-luna` | …**가장 무난한 선택** \| **LG B182W13 · 189L** \| 냉장 143L·냉동 46L, 인버터 컴프레서. 폭 55.5cm, 깊이 58.5cm라… | **포함** | "LG B182W13 · 189L … 폭 55.5cm, 깊이 58.5cm" — B182W13 자체 치수. |

→ 화면 값: `8편 중 4편` 유지(변경 없음).

> **질문 이름 정정(2026-12-23):** 이 문서 초안은 2~4번 질문을 `home-appliances-major-best-kimchi-refrigerator`로 적었으나, `answers.jsonl` 원문을 다시 확인하니 B182W13 자체 치수를 말한 4편은 모두 `home-appliances-major-best-refrigerator`(질문 “1인 가구용 소형 냉장고 추천해 줘”) 답변이다. `src/data/door-check-data.json`의 `sizeKeys`와 위 표를 모두 실제 질문 slug에 맞췄다. (`home-appliances-major-best-kimchi-refrigerator` 답변 26편에는 B182W13 이름 자체가 나오지 않는다.)

## 3. 새로 추가한 6종 — 원문 직접 판독 집계

| 제품 (사이트 slug) | AI 답변 등장 | 제품 자체 크기 언급 | 포함 판정 답변 (측정 주 · AI 모델 · 발췌) | 공식 W×D×H (출처) |
|---|---:|---:|---|---|
| 삼성 RT20FARL3S9 (`samsung-rt20farl3s9`) | 10편 | 4편 | 2026-12-13 · google-ai-overview: “가로 약 55cm·높이 약 145cm” <br> 2026-12-06 · gpt-6-luna: “가로 555 × 높이 1,445 × 깊이 637mm” <br> 2026-12-06 · google-ai-overview: “가로 약 55cm, 높이 약 145cm” <br> 2026-11-29 · gpt-6-luna: “55.5×144.5×63.7cm” | 55.5×63.7×144.5 · samsung.com/sec/support/model/RT20FARL3S9/ |
| LG B124W14 (`lg-b124w14`) | 4편 | 2편 | 2026-12-06 · gpt-6-luna: “475 × 1,170 × 487mm” <br> 2026-11-29 · gpt-6-luna: “47.5×117×48.7cm” | 47.5×48.7×117 · lge.co.kr/product/refrigerators/b124w14 |
| LG B243W32 (`lg-b243w32`) | 4편 | 1편 | 2026-12-06 · google-ai-overview: “241L 용량(555×1573×637mm)” | 55.5×63.7×157.3 · lge.co.kr/product/refrigerators/b243w32 |
| LG B245W22 (`lg-b245w22`) | 3편 | 1편 | 2026-11-29 · bing-copilot: “폭 555mm 슬림 설계 — 가로만 언급” | 55.5×63.7×157.3 · lge.co.kr/product/refrigerators/b245w22 |
| LG 트롬 워시콤보 FC2521 25/21 (`lg-fc2521tx6c`) | 10편 | 2편 | 2026-11-29 · gpt-6-luna: “FC2521SX6C 제품 치수 폭 700×높이 990×깊이 885mm” <br> 2026-12-20 · gpt-6-luna: “FC2521KX6C LG는 폭 700 × 높이 990 × 깊이 830mm (공식 885와 다름)” | 70×88.5×99 · lge.co.kr/product/wash-combo/fc2521tx6c |
| 삼성 비스포크 AI 콤보 WD90H25BHW (`samsung-wd90h25bhw`) | 3편 | 1편 | 2026-12-20 · gpt-6-luna: “삼성 모델은 폭 686 × 높이 1,110 × 깊이 875mm” | 68.6×87.5×111 · samsung.com/sec/support/model/WD90H25BHW/ |

### 단종으로 제외한 제품

- **LG 오브제컬렉션 워시타워 W2421WAMR (`lg-w2421wamr`)** — LG전자 공식 페이지(https://www.lge.co.kr/product/all-in-one-laundry/w2421wamr)에 **“단종 제품입니다.”**로 표시되어 2026-12-23 제품 목록·데이터에서 뺐다(등장 3편 / 자체 치수 언급 0편). 높이 189cm라 문 높이 확인이 따로 필요하고, 계산기가 다루지 않는 문 높이 안내를 제품마다 따로 붙이는 것보다 단종 제품을 목록에서 깔끔히 빼는 쪽을 택했다. 이 제품의 옛 주소는 `/`로 308 리다이렉트된다.

### 제외한 후보 (공식 치수를 확인하지 못했거나 중복·변형 표기)

- `LG B124S14`(1편)·`LG B053W14`(2편)·`LG B103W14`(2편): 등장이 적고 이번 9개 제품 범위에서 제외.
- `LG B2420WDR`/`W2520WHM`/`WD80H25BHB`/`WD90H25AHS`: 같은 라인의 다른 모델이거나 언급 2편 이하라 이번 9개 제품에서 제외.
- `삼성 DF18CB8600ER`: 의류관리기(에어드레서)로 세탁기·건조기가 아니어서 제외.
- 위 6종은 모두 제조사 공식 페이지에서 가로×깊이×높이를 직접 확인한 뒤에만 추가했다. 확인되지 않은 제품은 추가하지 않았다.
