#!/usr/bin/env python3
"""door-check 답변 원문 집계 빌더.

GenRank API v2 `GET /api/v2/questions/{slug}/results?language=ko&week={week}` 응답을
정규화해 모아 둔 answers.jsonl(정상 3,496편)에서 아래 값을 직접 계산한다.
숫자는 이 스크립트가 원문에서 계산한 값만 쓰고, 손으로 고치지 않는다.

  python3 scripts/build-door-data.py \
    /workspace/projects/genrank-geo-rx-research/v14/answers.jsonl \
    src/data/door-check-data.json

계산 항목
1) 통과 폭·반입 표현 키워드별 건수와 합집합(중복 제거)
   - 통로 폭 / 통로폭 / 복도 폭 / 복도폭 / 현관 폭 / 현관폭 / 문 폭 / 문폭
   - 문 너비 / 문틀 / 반입(단독 단어만: '초반입니다'·'후반입니다' 제외)
   - '주문 폭주'의 '문 폭'은 제외
2) 제품 3종(LG 트롬 워시콤보 · LG B182W13 · 삼성 S95H 65형)
   - 전체 등장 답변 수(제품 이름 정규식)
   - 이름 ±200자 안에 cm/mm 수치가 함께 나온 답변 수
   - 참고: ±120자 / ±80자 창 기준 값도 함께 저장(정의 민감도)
3) 문 열림·도어 반경(v14 정의) 편수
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

DOOR_OPEN = re.compile(
    r"문\s*(?:을\s*)?(?:열|여는|열림|개폐|열고)|문열림|문\s*여는|도어\s*(?:개폐|열림|열|반경|스윙)|"
    r"개폐\s*(?:반경|공간|범위|여유)|문짝\s*(?:간섭|여유|공간|반경)|열림\s*(?:반경|공간|여유)|개폐\s*반경"
)

PRODUCTS = [
    {
        "id": "washer",
        "slug": "lg-트롬-오브제컬렉션-워시콤보",
        "name": "LG 트롬 워시콤보",
        "pattern": re.compile(r"워시콤보|FH25KA|FH25WA", re.I),
    },
    {
        "id": "fridge",
        "slug": "lg-b182w13",
        "name": "LG B182W13",
        "pattern": re.compile(r"B182W13", re.I),
    },
    {
        "id": "tv",
        "slug": "samsung-s95h-oled",
        "name": "삼성 S95H 65형",
        "pattern": re.compile(r"S95H", re.I),
    },
]

WINDOWS = (80, 120, 200, 300)


def key(r):
    return (r["week"], r["slug"], r["model_id"])


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "/workspace/projects/genrank-geo-rx-research/v14/answers.jsonl"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "src/data/door-check-data.json"
    rows = [json.loads(line) for line in open(src, encoding="utf-8")]
    ok = [r for r in rows if r.get("status") == "ok"]

    # 1) 통과 폭·반입 키워드
    sets = {label: {key(r) for r in ok if rx.search(r["response_text"])} for label, rx in WIDTH_TERMS}
    banip_set = {key(r) for r in ok if BANIP.search(r["response_text"])}
    width_union = set().union(*sets.values())
    all_union = width_union | banip_set
    strict_tongro = len([r for r in ok if re.search(r"통로\s*폭|통로폭", r["response_text"])])

    terms = {label: len(s) for label, s in sets.items()}
    terms["반입"] = len(banip_set)

    # 2) 제품 3종
    products = {}
    for p in PRODUCTS:
        rx = p["pattern"]
        hits = [r for r in ok if rx.search(r["response_text"])]
        near_counts = {}
        for w in WINDOWS:
            n = 0
            for r in hits:
                t = r["response_text"]
                if any(UNIT.search(t[max(0, m.start() - w): m.end() + w]) for m in rx.finditer(t)):
                    n += 1
            near_counts[w] = n
        products[p["slug"]] = {
            "id": p["id"],
            "name": p["name"],
            "mentions": len(hits),
            "withSizeNear": near_counts[200],
            "withSizeWindow": {str(w): near_counts[w] for w in WINDOWS},
        }

    door_open = len([r for r in ok if DOOR_OPEN.search(r["response_text"])])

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
        },
        "passage": {
            "headline": len(all_union),
            "widthOnly": len(width_union),
            "widthTerms": {k: v for k, v in terms.items() if k != "반입"},
            "banip": len(banip_set),
            "listSixUnion": 0,  # 아래에서 채움
            "strictTongro": strict_tongro,
        },
        "doorOpen": door_open,
        "products": products,
    }
    # 브리프에 적힌 6종(통로 폭·통로폭·복도 폭·현관 폭·문 폭·반입)만 합쳤을 때
    six = {"통로 폭", "복도 폭", "현관 폭", "문 폭"}
    six_union = set().union(*[sets[k] for k in six]) | banip_set
    data["passage"]["listSixUnion"] = len(six_union)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
    print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
