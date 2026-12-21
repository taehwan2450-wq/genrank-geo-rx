import type { MetadataRoute } from "next";
import { listChallengeParams } from "@/lib/challenge";
import { EXAMPLE_PRESETS } from "@/lib/examples";
import { listExampleQuestions } from "@/lib/exampleData";

const BASE = "https://genrank-geo-rx.vercel.app";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date("2026-12-22T09:00:00+09:00");
  const questions = await listExampleQuestions();
  const challenges = await listChallengeParams();
  return [
    { url: `${BASE}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/design`, lastModified, changeFrequency: "monthly" as const, priority: 0.5 },
    ...EXAMPLE_PRESETS.map((preset) => ({
      url: `${BASE}/c/${preset.key}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
    ...EXAMPLE_PRESETS.map((preset) => ({
      url: `${BASE}/b/${preset.key}/${encodeURIComponent(preset.brand)}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...questions.map((question) => ({
      url: `${BASE}/q/${question.key}/${question.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
    ...challenges.map((challenge) => ({
      url: `${BASE}/play/${challenge.key}/${challenge.slug}`,
      lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.85,
    })),
  ];
}
