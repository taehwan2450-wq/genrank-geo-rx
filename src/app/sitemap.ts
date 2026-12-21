import type { MetadataRoute } from "next";
import { CATEGORY_TABS, SNAPSHOT_META, listShareParams, BUBBLE_SITE } from "@/lib/bubble";

const BASE = BUBBLE_SITE;

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(SNAPSHOT_META.generatedAt);
  return [
    { url: `${BASE}/`, lastModified, changeFrequency: "daily", priority: 1 },
    ...CATEGORY_TABS.map((c) => ({
      url: `${BASE}/?c=${c.key}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...listShareParams().map((p) => ({
      url: `${BASE}/bubble/${p.category}/${encodeURIComponent(p.entity)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
