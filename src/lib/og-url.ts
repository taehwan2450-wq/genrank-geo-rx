import { SITE_URL } from "./catalog-specs";

/** /api/og 동적 OG 이미지 절대 URL */
export function ogImageUrl(params: Record<string, string>): string {
  const sp = new URLSearchParams(params);
  return `${SITE_URL}/api/og?${sp.toString()}`;
}

export const DEFAULT_OG = `${SITE_URL}/og-v14.png`;
