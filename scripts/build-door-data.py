#!/usr/bin/env python3
"""door-check 답변 원문 집계 빌더 (v2 — 원문 직접 판독 기준).

GenRank API v2 `GET /api/v2/questions/{slug}/results?language=ko&week={week}` 응답을
정규화해 모아 둔 answers.jsonl(정상 3,496편)에서 아래 값을 계산한다.
숫자는 이 스크립트가 원문에서 계산한 값만 쓰고, 손으로 고치지 않는다.

  python3 scripts/build-door-data.py \
    /workspace/projects/genrank-geo-rx-research/v14/answers.jsonl \
    src/data/door-check-data.json \
    src/data/door-questions.json

계산 항목
1) 통과 폭·반입 표현 키워드별 건수와 합집합(중복 제거) — 첫 화면 큰 숫자 17편
2) 제품 10종
   - 전체 등장 답변 수(제품 이름·모델명 정규식)
   - '이 제품 자체의 크기(W×H×D)를 말한 답변' 수
     → 정규식 근접 창(±200자)은 다른 제품·LCD 크기·일반 설치 예시를 오탐하므로,
       SIZE_KEYS 에 사람이 원문을 직접 읽고 판정한 답변 키(week|slug|model_id)만 기록한다.
       스크립트는 각 키가 실제 answers.jsonl 에 있고 그 답변에 제품 이름이 나오는지 확인한다.
3) 대표 질문 12개 — 질문 원문·답변 수·AI 모델·통과 폭 표현이 나온 답변 인용·제품 언급 수
"""
import json
import re
import sys

UNIT = re.compile(r"(?<![\d.,])\d{1,4}(?:[.,]\d{1,3})?\s*(?:cm|mm|㎝|㎜|센티미터|센티|밀리미터|밀리)", re.I)

WIDTH_TERMS = [
    ("통로 폭", re.compile(r"통로\s*폭|통로폭")),
    ("복도 폭", re.compile(r"복도\s*폭|복도폭")),
    ("현관 폭", re.compile(r"현관\s*폭|현관폭")),
    ("문 폭", re.compile(r"(?<!주)문\s*폭|문폭")),
    ("문 너비", re.compile(r"문\s*너비")),
    ("문틀", re.compile(r"문틀")),
]
BANIP = re.compile(r"(?<![초후중])반입(?!니다)")
PASSAGE = re.compile(
    r"통로\s*폭|통로폭|복도\s*폭|복도폭|현관\s*폭|현관폭|(?<!주)문\s*폭|문폭|문\s*너비|문틀|(?<![초후중])반입(?!니다)"
)

DOOR_OPEN = re.compile(
    r"문\s*(?:을\s*)?(?:열|여는|열림|개폐|열고)|문열림|문\s*여는|도어\s*(?:개폐|열림|열|반경|스윙)|"
    r"개폐\s*(?:반경|공간|범위|여유)|문짝\s*(?:간섭|여유|공간|반경)|열림\s*(?:반경|공간|여유)|개폐\s*반경"
)

# 10개 제품 — 도면 치수(w, d, h cm)는 제조사 공식 스펙. size_keys 는 원문 직접 판독으로
# '그 제품 자체의 크기'를 말했다고 판정한 답변 키(week|question_slug|model_id).
PRODUCTS = [
    {
        "id": "washer",
        "slug": "lg-트롬-오브제컬렉션-워시콤보",
        "name": "LG 트롬 워시콤보",
        "kind": "세탁건조기",
        "pattern": re.compile(r"워시콤보|FH25KA|FH25WA", re.I),
        "size_keys": [
            # 2026-11-29 GPT-6 Luna: FC2521SX6C 워시콤보 자체 "폭 700×높이 990×깊이 885mm"
            "2026-11-29|home-appliances-major-best-washing-machine|openai/gpt-6-luna",
            # 2026-11-29 Naver AI Tab: 워시콤보 FH25WAX 자체 "70 x 136 x 83cm" (가로 70·깊이 83)
            "2026-11-29|home-appliances-major-best-washing-machine|serpapi/naver-ai-mode",
        ],
    },
    {
        "id": "fridge",
        "slug": "lg-b182w13",
        "name": "LG B182W13",
        "kind": "냉장고",
        "pattern": re.compile(r"B182W13", re.I),
        "size_keys": [
            "2026-12-20|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
            "2026-12-13|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
            "2026-12-06|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
            "2026-11-29|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
        ],
    },
    {
        "id": "tv",
        "slug": "samsung-s95h-oled",
        "name": "삼성 S95H 65형",
        "kind": "TV, 스탠드 포함",
        "pattern": re.compile(r"S95H", re.I),
        "size_keys": [],
    },
    {
        "id": "fridge-rt20",
        "slug": "samsung-rt20farl3s9",
        "name": "삼성 RT20FARL3S9",
        "kind": "냉장고",
        "pattern": re.compile(r"RT20FARL3S9", re.I),
        "size_keys": [
            "2026-12-13|home-appliances-major-best-refrigerator|serpapi/google-ai-overview",
            "2026-12-06|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
            "2026-12-06|home-appliances-major-best-refrigerator|serpapi/google-ai-overview",
            "2026-11-29|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
        ],
    },
    {
        "id": "fridge-b124",
        "slug": "lg-b124w14",
        "name": "LG B124W14",
        "kind": "냉장고",
        "pattern": re.compile(r"B124W14", re.I),
        "size_keys": [
            "2026-12-06|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
            "2026-11-29|home-appliances-major-best-refrigerator|openai/gpt-6-luna",
        ],
    },
    {
        "id": "fridge-b243",
        "slug": "lg-b243w32",
        "name": "LG B243W32",
        "kind": "냉장고",
        "pattern": re.compile(r"B243W32", re.I),
        "size_keys": [
            "2026-12-06|home-appliances-major-best-refrigerator|serpapi/google-ai-overview",
        ],
    },
    {
        "id": "fridge-b245",
        "slug": "lg-b245w22",
        "name": "LG B245W22",
        "kind": "냉장고",
        "pattern": re.compile(r"B245W22", re.I),
        "size_keys": [
            # 가로 555mm만 언급(깊이 없음)
            "2026-11-29|home-appliances-major-best-refrigerator|serpapi/bing-copilot",
        ],
    },
    {
        "id": "washer-fc2521",
        "slug": "lg-fc2521tx6c",
        "name": "LG 트롬 워시콤보 FC2521 (25/21)",
        "kind": "세탁건조기",
        "pattern": re.compile(r"FC2521(?:TX|SX|KX)6C", re.I),
        "size_keys": [
            "2026-11-29|home-appliances-major-best-washing-machine|openai/gpt-6-luna",
            "2026-12-20|home-appliances-major-best-washing-machine|openai/gpt-6-luna",
        ],
    },
    {
        "id": "washer-tower",
        "slug": "lg-w2421wamr",
        "name": "LG 오브제컬렉션 워시타워 W2421WAMR",
        "kind": "세탁건조기",
        "pattern": re.compile(r"W2421WAMR", re.I),
        "size_keys": [],
    },
    {
        "id": "washer-combo",
        "slug": "samsung-wd90h25bhw",
        "name": "삼성 비스포크 AI 콤보 WD90H25BHW",
        "kind": "세탁건조기",
        "pattern": re.compile(r"WD90H25BHW", re.I),
        "size_keys": [
            "2026-12-20|home-appliances-major-best-washing-machine|openai/gpt-6-luna",
        ],
    },
]

# 대표 질문 페이지(/q/[slug]) 12개
QUESTION_SLUGS = [
    "home-appliances-major-best-refrigerator",
    "home-appliances-major-best-washing-machine",
    "home-appliances-major-best-kimchi-refrigerator",
    "home-appliances-major-transactional-air-conditioner",
    "home-appliances-major-best-dishwasher",
    "home-appliances-major-best-clothing-care",
    "home-appliances-major-best-induction",
    "home-furniture-best-sofa",
    "home-storage-best-shelving-hanger",
    "rental-best-general-2",
    "home-furniture-best-dining-table",
    "home-best-general-3",
]

CATEGORY_LABEL_BY_PREFIX = [
    ("home-appliances-major", "대형 가전"),
    ("home-appliances-small", "소형 주방가전"),
    ("home-furniture", "가구"),
    ("home-storage", "수납·정리"),
    ("home-mattresses", "매트리스"),
    ("home-vacuums", "청소기"),
    ("home-air", "공기청정·냉난방"),
    ("rental", "렌탈"),
    ("furniture", "원룸 가구"),
    ("home", "홈·리빙"),
]


def key(r):
    return f"{r['week']}|{r['slug']}|{r['model_id']}"


def cat_label(slug):
    for prefix, label in CATEGORY_LABEL_BY_PREFIX:
        if slug.startswith(prefix):
            return label
    return "생활"


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "/workspace/projects/genrank-geo-rx-research/v14/answers.jsonl"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "src/data/door-check-data.json"
    q_out_path = sys.argv[3] if len(sys.argv) > 3 else "src/data/door-questions.json"
    rows = [json.loads(line) for line in open(src, encoding="utf-8")]
    ok = [r for r in rows if r.get("status") == "ok"]
    by_key = {key(r): r for r in ok}

    # 1) 통과 폭·반입 키워드
    sets = {label: {key(r) for r in ok if rx.search(r["response_text"])} for label, rx in WIDTH_TERMS}
    banip_set = {key(r) for r in ok if BANIP.search(r["response_text"])}
    width_union = set().union(*sets.values())
    all_union = width_union | banip_set
    strict_tongro = len([r for r in ok if re.search(r"통로\s*폭|통로폭", r["response_text"])])

    terms = {label: len(s) for label, s in sets.items()}
    terms["반입"] = len(banip_set)

    # 2) 제품 10종 — 등장 답변 수 + 직접 판독 size_keys 검증
    products = {}
    for p in PRODUCTS:
        rx = p["pattern"]
        hits = [r for r in ok if rx.search(r["response_text"])]
        hit_keys = {key(r) for r in hits}
        size_keys = []
        for k in p["size_keys"]:
            if k not in by_key:
                raise SystemExit(f"size key not found in answers.jsonl: {k}")
            if k not in hit_keys:
                raise SystemExit(f"size key does not mention product pattern: {p['slug']} {k}")
            size_keys.append(k)
        products[p["slug"]] = {
            "id": p["id"],
            "name": p["name"],
            "mentions": len(hits),
            "sizeMentions": len(size_keys),
            "sizeKeys": size_keys,
        }

    door_open = len([r for r in ok if DOOR_OPEN.search(r["response_text"])])

    six = {"통로 폭", "복도 폭", "현관 폭", "문 폭"}
    six_union = set().union(*[sets[k] for k in six]) | banip_set

    data = {
        "meta": {
            "verifiedAt": "2026-12-23",
            "source": "GenRank.com",
            "sourceUrl": "https://www.genrank.com/ko-kr",
            "apiEndpoint": "GET /api/v2/questions/{slug}/results?language=ko&week={week}",
            "answersTotal": len(rows),
            "answersOk": len(ok),
            "questions": len({r["slug"] for r in ok}),
            "periodStart": "2026-11-29",
            "periodEnd": "2026-12-20",
            "weeks": ["2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20"],
            "sizeMethod": "원문 직접 판독: 제품 이름이 나온 답변 중 그 제품 자체의 가로·높이·깊이(cm/mm)를 말한 답변만 집계",
        },
        "passage": {
            "headline": len(all_union),
            "widthOnly": len(width_union),
            "widthTerms": {k: v for k, v in terms.items() if k != "반입"},
            "banip": len(banip_set),
            "listSixUnion": len(six_union),
            "strictTongro": strict_tongro,
        },
        "doorOpen": door_open,
        "products": products,
    }

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    # 3) 대표 질문 페이지 데이터
    by_q = {}
    for r in ok:
        by_q.setdefault(r["slug"], []).append(r)

    questions = []
    for slug in QUESTION_SLUGS:
        rs = by_q.get(slug)
        if not rs:
            raise SystemExit(f"question slug not found in answers: {slug}")
        passage_rows = [r for r in rs if PASSAGE.search(r["response_text"])]
        quotes = []
        for r in passage_rows[:4]:
            t = r["response_text"]
            m = PASSAGE.search(t)
            s = max(0, m.start() - 90)
            e = min(len(t), m.end() + 110)
            excerpt = re.sub(r"\s+", " ", t[s:e]).strip()
            quotes.append(
                {
                    "week": r["week"],
                    "model": r["model_id"],
                    "term": m.group(0),
                    "excerpt": ("…" + excerpt + "…") if s > 0 or e < len(t) else excerpt,
                }
            )
        prod_counts = {}
        for p in PRODUCTS:
            rx = p["pattern"]
            mh = [r for r in rs if rx.search(r["response_text"])]
            sh = [r for r in mh if key(r) in set(p["size_keys"])]
            prod_counts[p["slug"]] = {"mentions": len(mh), "sizeMentions": len(sh)}
        models = {}
        for r in rs:
            models[r["model_id"]] = models.get(r["model_id"], 0) + 1
        questions.append(
            {
                "slug": slug,
                "question": rs[0]["question_text"],
                "categoryLabel": cat_label(slug),
                "answers": len(rs),
                "weeks": sorted({r["week"] for r in rs}),
                "models": [{"model": k, "answers": v} for k, v in sorted(models.items(), key=lambda x: (-x[1], x[0]))],
                "passageAnswers": len(passage_rows),
                "quotes": quotes,
                "products": prod_counts,
            }
        )

    with open(q_out_path, "w", encoding="utf-8") as f:
        json.dump({"generatedAt": "2026-12-23", "questions": questions}, f, ensure_ascii=False, indent=2)

    print(json.dumps(data, ensure_ascii=False, indent=2))
    print(f"\nquestions written: {len(questions)} -> {q_out_path}")


if __name__ == "__main__":
    main()
