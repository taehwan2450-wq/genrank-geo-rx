import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExampleReportShell from "@/components/ExampleReportShell";
import { EXAMPLE_CATEGORY_KEYS, buildExamplePayload } from "@/lib/exampleData";
import { ogImageMeta } from "@/lib/og";
import { measurementWeek } from "@/lib/week";

export function generateStaticParams() {
  return EXAMPLE_CATEGORY_KEYS.map((key) => ({ key }));
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const payload = await buildExamplePayload(key);
  if (!payload) return { title: "업종 예시 리포트 | GEO Patch Studio" };
  const { diagnosis, patch } = payload;
  const week = measurementWeek(diagnosis.meta.weekStart);
  const title = `${diagnosis.category.name} AI 인용 패치 예시 — ${diagnosis.brand.name} (${patch.score.total}점 → ${patch.simulation.after.total}점) | GEO Patch Studio`;
  const description = `${diagnosis.category.name} 업종 실제 AI 질문 ${patch.questionCoverage.total}개와 AI 인용 출처로 "${diagnosis.brand.name}" 예시 초안을 채점한 결과: AI 인용 적합도 ${patch.score.total}점(${patch.score.grade}) → 패치 후 예상 ${patch.simulation.after.total}점(${patch.simulation.after.grade}). 누락 질문 ${patch.questionCoverage.missing.length}개, JSON-LD(FAQPage+${patch.jsonLd.schemaType}), Before→After 원고 패치 포함. GenRank 측정 주차 ${week?.short ?? diagnosis.meta.weekStart} · 출처: GenRank.com`;
  const ogParams = {
    title: `${diagnosis.category.name} AI 인용 패치 — ${diagnosis.brand.name} ${patch.score.total}점 → ${patch.simulation.after.total}점`,
    sub: `${diagnosis.category.name} 실제 AI 질문 ${patch.questionCoverage.total}개·인용 출처로 채점한 예시 리포트. 누락 질문 ${patch.questionCoverage.missing.length}개, JSON-LD(FAQPage+${patch.jsonLd.schemaType})·원고 패치 포함.`,
    badge: `${patch.score.total}점 → ${patch.simulation.after.total}점`,
    kicker: `${diagnosis.category.name} 업종 예시 리포트`,
    foot: `데이터 출처: GenRank.com · 측정 주차 ${week?.short ?? diagnosis.meta.weekStart}`,
  };
  return {
    title,
    description,
    alternates: { canonical: `/c/${key}` },
    openGraph: { title, description, type: "website", locale: "ko_KR", url: `/c/${key}`, images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title, description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
}

export default async function CategoryExamplePage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const payload = await buildExamplePayload(key);
  if (!payload) notFound();
  return <ExampleReportShell payload={payload} kindLabel="업종별 예시 리포트" />;
}
