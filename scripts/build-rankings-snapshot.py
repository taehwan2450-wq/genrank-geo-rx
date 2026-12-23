#!/usr/bin/env python3
"""door-check 순위 저장본(스냅샷) 빌더.

GenRank API v2 `GET /categories/{key}/rankings?language=ko&limit=50` 응답에서
첫 화면에 쓰는 10개 제품의 순위·점수·전주 순위와 측정 주(week_start)만 추려
src/data/rankings-snapshot.json 으로 저장한다.

  # 이미 받아 둔 v14 실측 스냅샷(catalog-snapshot.json)에서 추리기
  python3 scripts/build-rankings-snapshot.py \
    src/data/catalog-snapshot.json src/data/rankings-snapshot.json

원본 스냅샷에 없는 제품(추가 7종)은 현재 출력 파일(rankings-snapshot.json)의 값을 그대로 유지한다.
실시간 API로 저장본을 새로 받으려면 `node scripts/refresh-rankings.mjs` 를 쓴다
(GENRANK_API_KEY 환경변수는 서버/스크립트에서만 읽는다).
"""
import json
import os
import sys

ITEMS = {
    "lg-트롬-오브제컬렉션-워시콤보": {
        "genrankSlug": "lg-트롬-오브제컬렉션-워시콤보",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG 트롬 워시콤보",
    },
    "lg-b182w13": {
        "genrankSlug": "lg-b182w13",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG B182W13",
    },
    "samsung-rt20farl3s9": {
        "genrankSlug": "삼성-rt20farl3s9",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "삼성 RT20FARL3S9",
    },
    "lg-b124w14": {
        "genrankSlug": "lg-b124w14",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG B124W14",
    },
    "lg-b243w32": {
        "genrankSlug": "lg-b243w32",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG B243W32",
    },
    "lg-b245w22": {
        "genrankSlug": "lg-b245w22-241l-간냉식",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG B245W22",
    },
    "lg-fc2521tx6c": {
        "genrankSlug": "lg-트롬-ai-오브제컬렉션-워시콤보-fc2521tx6c",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG 트롬 워시콤보 FC2521 (25/21)",
    },
    "lg-w2421wamr": {
        "genrankSlug": "lg-오브제컬렉션-워시타워-w2421wamr-세탁기-건조기-일체형-화이트",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "LG 오브제컬렉션 워시타워 W2421WAMR",
    },
    "samsung-wd90h25bhw": {
        "genrankSlug": "삼성-비스포크-ai-콤보-wd90h25bhw",
        "category": "products-home-appliances-major",
        "categoryLabel": "대형 가전",
        "displayName": "삼성 비스포크 AI 콤보 WD90H25BHW",
    },
    "samsung-s95h-oled": {
        "genrankSlug": "samsung-s95h-oled",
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
    prev = json.load(open(out_path, encoding="utf-8")) if os.path.exists(out_path) else {}

    cats = {}
    items = {}
    for slug, meta in ITEMS.items():
        key = meta["category"]
        cat = snap["categories"][key]
        cats[key] = {
            "key": key,
            "label": meta["categoryLabel"],
            "total": cat.get("total"),
            "weekStart": cat.get("weekStart"),
            "previousWeek": cat.get("previousWeek"),
        }
        row = cat.get("items", {}).get(slug) or cat.get("items", {}).get(meta["genrankSlug"])
        if row:
            items[slug] = {
                "slug": slug,
                "genrankSlug": meta["genrankSlug"],
                "name": meta["displayName"],
                "genrankName": row.get("name"),
                "category": key,
                "categoryLabel": meta["categoryLabel"],
                "rank": row["rank"],
                "score": r1(row["score"]),
                "previousRank": row.get("previousRank"),
                "weekStart": cat.get("weekStart"),
            }
        elif slug in prev.get("items", {}):
            items[slug] = prev["items"][slug]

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
