import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExampleReportShell from "@/components/ExampleReportShell";
import { EXAMPLE_PRESETS } from "@/lib/examples";
import { buildExamplePayload } from "@/lib/exampleData";
import { ogImageMeta } from "@/lib/og";
import { measurementWeek } from "@/lib/week";

export function generateStaticParams() {
  return EXAMPLE_PRESETS.map((preset) => ({ key: preset.key, brand: preset.brand }));
}

export async function generateMetadata({ params }: { params: Promise<{ key: string; brand: string }> }): Promise<Metadata> {
  const { key, brand } = await params;
  const payload = await buildExamplePayload(key, safeDecode(brand));
  if (!payload) return { title: "브랜드 예시 리포트 | GEO Patch Studio" };
  const { diagnosis, patch } = payload;
  const week = measurementWeek(diagnosis.meta.weekStart);
  const title = `${diagnosis.brand.name} AI 인용 패치 리포트 — ${diagnosis.category.name} (${patch.score.total}점 → ${patch.simulation.after.total}점) | GEO Patch Studio`;
  const description = `${diagnosis.brand.name}(${diagnosis.category.name}) 예시 초안을 GenRank 실제 AI 질문·인용 출처로 채점: AI 인용 적합도 ${patch.score.total}점 → 패치 후 예상 ${patch.simulation.after.total}점. JSON-LD와 구조화 원고 패치 포함. GenRank 측정 주차 ${week?.short ?? diagnosis.meta.weekStart} · 출처: GenRank.com`;
  const ogParams = {
    title: `${diagnosis.brand.name} AI 인용 패치 리포트 (${diagnosis.category.name})`,
    sub: `예시 초안 ${patch.score.total}점 → 패치 후 ${patch.simulation.after.total}점. 누락 질문 ${patch.questionCoverage.missing.length}개·JSON-LD·원고 패치 포함.`,
    badge: `${patch.score.total}점 → ${patch.simulation.after.total}점`,
    kicker: `${diagnosis.category.name} · 브랜드별 예시 리포트`,
    foot: `데이터 출처: GenRank.com · 측정 주차 ${week?.short ?? diagnosis.meta.weekStart}`,
  };
  return {
    title,
    description,
    alternates: { canonical: `/b/${key}/${brand}` },
    openGraph: { title, description, type: "website", locale: "ko_KR", url: `/b/${key}/${brand}`, images: ogImageMeta(ogParams) },
    twitter: { card: "summary_large_image", title, description, images: ogImageMeta(ogParams).map((img) => img.url) },
  };
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export default async function BrandExamplePage({ params }: { params: Promise<{ key: string; brand: string }> }) {
  const { key, brand } = await params;
  const payload = await buildExamplePayload(key, safeDecode(brand));
  if (!payload) notFound();
  return <ExampleReportShell payload={payload} kindLabel="브랜드별 예시 리포트" />;
}
