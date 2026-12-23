#!/usr/bin/env python3
"""door-check 순위 저장본(스냅샷) 빌더.

GenRank API v2 `GET /categories/{key}/rankings?language=ko&limit=50` 응답에서
첫 화면에 쓰는 3개 제품의 순위·점수·전주 순위와 측정 주(week_start)만 추려
src/data/rankings-snapshot.json 으로 저장한다.

  # 이미 받아 둔 v14 실측 스냅샷에서 추리기
  python3 scripts/build-rankings-snapshot.py \
    /workspace/projects/genrank-geo-rx-research/.../src/data/catalog-snapshot.json \
    src/data/rankings-snapshot.json

실시간 API로 저장본을 새로 받으려면 `node scripts/refresh-rankings.mjs` 를 쓴다
(GENRANK_API_KEY 환경변수는 서버/스크립트에서만 읽는다).
"""
import json
import sys

ITEMS = {
    "lg-트롬-오브제컬렉션-워시콤보": {
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG 트롬 워시콤보",
    },
    "lg-b182w13": {
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG B182W13",
    },
    "samsung-s95h-oled": {
        "category": "products-electronics-tvs",
        "categoryLabel": "TV",
        "displayName": "삼성 S95H 65형",
    },
}


def r1(x):
    return round(float(x) * 10) / 10


def main():
    src = sys.argv[1] if len(sys.argv) > 1 else "src/data/catalog-snapshot.json"
    out_path = sys.argv[2] if len(sys.argv) > 2 else "src/data/rankings-snapshot.json"
    snap = json.load(open(src, encoding="utf-8"))

    cats = {}
    items = {}
    for slug, meta in ITEMS.items():
        key = meta["category"]
        cat = snap["categories"][key]
        row = cat["items"][slug]
        cats[key] = {
            "key": key,
            "label": meta["categoryLabel"],
            "total": cat.get("total"),
            "weekStart": cat.get("weekStart"),
            "previousWeek": cat.get("previousWeek"),
        }
        items[slug] = {
            "slug": slug,
            "name": meta["displayName"],
            "genrankName": row.get("name"),
            "category": key,
            "categoryLabel": meta["categoryLabel"],
            "rank": row["rank"],
            "score": r1(row["score"]),
            "previousRank": row.get("previousRank"),
        }

    out = {
        "generatedAt": snap.get("generatedAt"),
        "weekStart": snap.get("weekStart"),
        "previousWeek": snap.get("previousWeek"),
        "source": "GenRank API v2 GET /categories/{key}/rankings?language=ko&limit=50",
        "note": "2026-52주 실측 프로브 저장본. scripts/refresh-rankings.mjs 가 같은 형식으로 갱신한다.",
        "categories": cats,
        "items": items,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(json.dumps(out, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
