import type { MetadataRoute } from "next";
import { getSnapshotCatalog } from "@/lib/catalog";
import { CATEGORIES, ITEMS, PRESET_ORDER, SITE_URL, itemPath } from "@/lib/catalog-specs";

export default function sitemap(): MetadataRoute.Sitemap {
  const snap = getSnapshotCatalog();
  const lastModified = new Date(snap.generatedAt);
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "daily", priority: 1 },
    ...PRESET_ORDER.map((preset) => ({
      url: `${SITE_URL}/room/${preset}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...CATEGORIES.map((c) => ({
      url: `${SITE_URL}/palette/${c.key}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...ITEMS.map((it) => ({
      url: `${SITE_URL}${encodeURI(itemPath(it))}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
