import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/catalog-specs";
import { DOOR_CATEGORIES, DOOR_PRODUCTS, doorCategoryPath, doorProductPath, doorQuestionPath } from "@/lib/door-products";
import questionsJson from "@/data/door-questions.json";

const questions = questionsJson.questions as { slug: string }[];

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/audit`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    ...DOOR_CATEGORIES.map((c) => ({
      url: `${SITE_URL}${doorCategoryPath(c.key)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...DOOR_PRODUCTS.map((p) => ({
      url: `${SITE_URL}${doorProductPath(p.slug)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...questions.map((q) => ({
      url: `${SITE_URL}${doorQuestionPath(q.slug)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
  ];
}
