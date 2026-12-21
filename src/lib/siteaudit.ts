import { lookup } from "node:dns/promises";
import net from "node:net";
import { fmtInt, fmtPct } from "./labels";
import { matchQuestionsForText } from "./patch";
import type { DiagnosisResponse, SiteAuditCheck, SiteAuditJoined, SiteAuditQuestionHit, SiteAuditResult } from "./types";

/**
 * 실제 URL 크롤 검사 (외부 데이터 결합).
 * 사용자가 입력한 홈페이지를 서버에서 직접 가져와 메타 태그·제목·JSON-LD·본문 구조를 검사하고
 * GenRank의 AI 질문·인용 도메인·출처 유형 데이터와 대조한다.
 *
 * 안전장치: http/https만, localhost·사설 IP·링크로컬·CGNAT·IPv6 사설 대역 차단(DNS 조회 포함),
 * 리다이렉트 4회 제한(매 홉 재검사), 8초 타임아웃, 응답 400KB 상한.
 */

const MAX_BYTES = 400_000;
const TIMEOUT_MS = 8_000;
const MAX_REDIRECTS = 4;
const UA = "Mozilla/5.0 (compatible; GEOPatchStudioBot/1.0; +https://genrank-geo-rx.vercel.app)";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);

export class SiteAuditError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export function normalizeSiteUrl(raw: string): URL {
  const trimmed = raw.trim();
  if (!trimmed) throw new SiteAuditError("EMPTY_URL", "홈페이지 주소를 입력해 주세요.");
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    throw new SiteAuditError("INVALID_SCHEME", "http 또는 https 주소만 검사할 수 있습니다.");
  }
  if (/^(file|data|javascript|ftp|mailto):/i.test(trimmed)) {
    throw new SiteAuditError("INVALID_SCHEME", "http 또는 https 주소만 검사할 수 있습니다.");
  }
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    throw new SiteAuditError("INVALID_URL", "주소 형식이 올바르지 않습니다. 예: https://my-site.com");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SiteAuditError("INVALID_SCHEME", "http 또는 https 주소만 검사할 수 있습니다.");
  }
  if (url.username || url.password) {
    throw new SiteAuditError("URL_CREDENTIALS", "로그인 정보가 들어간 주소는 검사할 수 없습니다.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (BLOCKED_HOSTNAMES.has(host) || host.endsWith(".local") || host.endsWith(".internal") || host.endsWith(".localhost")) {
    throw new SiteAuditError("BLOCKED_HOST", "내부 주소(localhost·사설망)는 검사할 수 없습니다.");
  }
  if (net.isIP(host) && isPrivateIp(host)) {
    throw new SiteAuditError("BLOCKED_HOST", "사설 IP 주소는 검사할 수 없습니다.");
  }
  return url;
}

export function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const p = ip.split(".").map((x) => Number(x));
    if (p.some((n) => Number.isNaN(n))) return true;
    if (p[0] === 0 || p[0] === 10 || p[0] === 127) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 100 && p[1] >= 64 && p[1] <= 127) return true; // CGNAT 100.64.0.0/10
    if (p[0] >= 224) return true; // multicast·reserved
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower === "::") return true;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA fc00::/7
    if (/^fe[89ab]/.test(lower)) return true; // link-local fe80::/10
    if (lower.startsWith("::ffff:")) return isPrivateIp(lower.slice("::ffff:".length));
    return false;
  }
  return true;
}

async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new SiteAuditError("BLOCKED_HOST", "사설 IP 주소는 검사할 수 없습니다.");
    return;
  }
  try {
    const addrs = await lookup(host, { all: true, verbatim: true });
    if (addrs.length === 0) throw new SiteAuditError("DNS_FAIL", "도메인 주소를 찾을 수 없습니다.");
    if (addrs.some((a) => isPrivateIp(a.address))) {
      throw new SiteAuditError("BLOCKED_HOST", "내부망으로 연결되는 주소는 검사할 수 없습니다.");
    }
  } catch (err) {
    if (err instanceof SiteAuditError) throw err;
    throw new SiteAuditError("DNS_FAIL", "도메인 주소를 찾지 못했습니다. 주소를 확인해 주세요.");
  }
}

async function readLimited(res: Response, maxBytes: number): Promise<Uint8Array> {
  const reader = res.body?.getReader();
  if (!reader) {
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.slice(0, maxBytes);
  }
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    chunks.push(value);
    total += value.length;
    if (total >= maxBytes) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  const out = new Uint8Array(Math.min(total, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    if (offset >= out.length) break;
    const slice = chunk.subarray(0, Math.min(chunk.length, out.length - offset));
    out.set(slice, offset);
    offset += slice.length;
  }
  return out;
}

function decodeBytes(bytes: Uint8Array, contentType: string | null): string {
  let charset = /charset=([\w-]+)/i.exec(contentType ?? "")?.[1] ?? null;
  if (!charset) {
    const head = new TextDecoder("latin1").decode(bytes.subarray(0, 2048));
    charset = /<meta[^>]+charset=["']?([\w-]+)/i.exec(head)?.[1] ?? null;
  }
  const normalized = (charset ?? "utf-8").toLowerCase();
  try {
    return new TextDecoder(normalized, { fatal: false }).decode(bytes);
  } catch {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
  }
}

function decodeEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num: string) => String.fromCodePoint(Number(num)));
}

function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<template[\s\S]*?<\/template>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function parseAttrs(tag: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const re = /([a-zA-Z_:][\w:.-]*)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tag))) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[3] ?? m[4] ?? m[5] ?? "");
  }
  return attrs;
}

function findMeta(html: string, key: "name" | "property" | "http-equiv", value: string): string | null {
  const re = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const attrs = parseAttrs(m[0]);
    if ((attrs[key] ?? "").toLowerCase() === value.toLowerCase()) {
      return (attrs.content ?? "").trim() || null;
    }
  }
  return null;
}

function findLink(html: string, rel: string): string | null {
  const re = /<link\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const attrs = parseAttrs(m[0]);
    const rels = (attrs.rel ?? "").toLowerCase().split(/\s+/);
    if (rels.includes(rel.toLowerCase()) && attrs.href) return attrs.href.trim();
  }
  return null;
}

function collectJsonLdTypes(node: unknown, types: Set<string>, depth = 0): void {
  if (depth > 8 || node === null || node === undefined) return;
  if (Array.isArray(node)) {
    for (const item of node) collectJsonLdTypes(item, types, depth + 1);
    return;
  }
  if (typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  const t = obj["@type"];
  if (typeof t === "string") types.add(t);
  if (Array.isArray(t)) for (const item of t) if (typeof item === "string") types.add(item);
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object") collectJsonLdTypes(value, types, depth + 1);
  }
}

function countFaqQuestions(node: unknown, depth = 0): number {
  if (depth > 8 || node === null || node === undefined) return 0;
  if (Array.isArray(node)) return node.reduce((sum, item) => sum + countFaqQuestions(item, depth + 1), 0);
  if (typeof node !== "object") return 0;
  const obj = node as Record<string, unknown>;
  const t = obj["@type"];
  const isFaq = t === "FAQPage" || (Array.isArray(t) && t.includes("FAQPage"));
  let count = 0;
  if (isFaq) {
    const main = obj.mainEntity;
    if (Array.isArray(main)) count += main.length;
    else if (main && typeof main === "object") count += 1;
  }
  for (const value of Object.values(obj)) {
    if (value && typeof value === "object" && value !== obj.mainEntity) count += countFaqQuestions(value, depth + 1);
  }
  return count;
}

const businessTypes = ["LocalBusiness", "Dentist", "Restaurant", "Store", "MedicalBusiness", "MedicalClinic", "ProfessionalService", "HealthAndBeautyBusiness", "AutomotiveBusiness", "EducationalOrganization", "Hotel", "HomeAndConstructionBusiness", "LegalService", "FinancialService"];
const serviceTypes = ["Service", "FoodEstablishment", "Product", "Offer", "SoftwareApplication", "WebApplication", "MobileApplication"];
const orgTypes = ["Organization", "Corporation", "NGO", "GovernmentOrganization", "EducationalOrganization"];

function hasAnyType(types: string[], candidates: string[]): boolean {
  return types.some((t) => candidates.some((c) => t === c || t.endsWith(c)));
}

interface ParsedPage {
  title: string | null;
  metaDescription: string | null;
  ogTitle: string | null;
  ogDescription: string | null;
  ogImage: string | null;
  twitterCard: string | null;
  canonical: string | null;
  robots: string | null;
  lang: string | null;
  hasViewport: boolean;
  h1: string[];
  h2Count: number;
  h3Count: number;
  imgCount: number;
  imgAltCount: number;
  jsonLdBlocks: number;
  jsonLdTypes: string[];
  faqQuestionCount: number;
  hasLocalBusiness: boolean;
  hasService: boolean;
  hasOrganization: boolean;
  text: string;
}

/** HTML 문자열을 검사 가능한 구조로 파싱한다 (외부 의존성 없는 경량 파서). */
export function parseHtmlPage(html: string): ParsedPage {
  const titleRaw = /<title\b[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? null;
  const title = titleRaw ? decodeEntities(titleRaw).replace(/\s+/g, " ").trim() : null;

  const langAttr = /<html\b[^>]*>/i.exec(html)?.[0] ?? "";
  const lang = (parseAttrs(langAttr).lang ?? "").trim() || null;

  const viewport = findMeta(html, "name", "viewport") ?? "";

  const h1: string[] = [];
  const h1Re = /<h1\b[^>]*>([\s\S]*?)<\/h1>/gi;
  let m: RegExpExecArray | null;
  while ((m = h1Re.exec(html))) {
    const text = stripTags(m[1]);
    if (text) h1.push(text.slice(0, 160));
  }
  const h2Count = (html.match(/<h2\b/gi) ?? []).length;
  const h3Count = (html.match(/<h3\b/gi) ?? []).length;

  let imgCount = 0;
  let imgAltCount = 0;
  const imgRe = /<img\b[^>]*>/gi;
  while ((m = imgRe.exec(html))) {
    imgCount += 1;
    const attrs = parseAttrs(m[0]);
    if ((attrs.alt ?? "").trim().length > 0) imgAltCount += 1;
  }

  const types = new Set<string>();
  let jsonLdBlocks = 0;
  let faqQuestions = 0;
  const ldRe = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  while ((m = ldRe.exec(html))) {
    jsonLdBlocks += 1;
    try {
      const parsed = JSON.parse(m[1].trim());
      collectJsonLdTypes(parsed, types);
      faqQuestions += countFaqQuestions(parsed);
    } catch {
      // 깨진 JSON-LD는 개수만 세고 타입은 건너뛴다.
    }
  }

  // 본문 텍스트 (JSON-LD·스크립트 제외) — FAQ가 JSON-LD에 없으면 본문의 물음표 소제목을 센다.
  const text = stripTags(html);
  if (faqQuestions === 0) {
    const headingRe = /<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi;
    while ((m = headingRe.exec(html))) {
      const heading = stripTags(m[1]);
      if (heading.includes("?") || heading.includes("？")) faqQuestions += 1;
    }
  }

  const jsonLdTypes = [...types];
  const ogImageRaw = findMeta(html, "property", "og:image") ?? findMeta(html, "name", "og:image");

  return {
    title,
    metaDescription: findMeta(html, "name", "description"),
    ogTitle: findMeta(html, "property", "og:title") ?? findMeta(html, "name", "og:title"),
    ogDescription: findMeta(html, "property", "og:description") ?? findMeta(html, "name", "og:description"),
    ogImage: ogImageRaw,
    twitterCard: findMeta(html, "name", "twitter:card"),
    canonical: findLink(html, "canonical"),
    robots: findMeta(html, "name", "robots"),
    lang,
    hasViewport: /width\s*=\s*device-width/i.test(viewport),
    h1,
    h2Count,
    h3Count,
    imgCount,
    imgAltCount,
    jsonLdBlocks,
    jsonLdTypes,
    faqQuestionCount: faqQuestions,
    hasLocalBusiness: hasAnyType(jsonLdTypes, businessTypes),
    hasService: hasAnyType(jsonLdTypes, serviceTypes),
    hasOrganization: hasAnyType(jsonLdTypes, orgTypes),
    text,
  };
}

function buildOnPageChecks(result: Omit<SiteAuditResult, "checks" | "score" | "summary">): SiteAuditCheck[] {
  const truncate = (value: string, max = 70) => (value.length > max ? `${value.slice(0, max)}…` : value);
  const descLen = result.metaDescriptionLength;
  const titleLen = result.titleLength;
  const altRatio = result.imgCount > 0 ? result.imgAltCount / result.imgCount : 1;

  return [
    {
      key: "title",
      label: "title 제목 태그",
      passed: Boolean(result.title) && titleLen >= 10 && titleLen <= 65,
      weight: 10,
      detail: result.title ? `${titleLen}자: “${truncate(result.title)}”` : "title 태그 없음",
      hint: "10~60자 안에 브랜드·업종·지역·핵심 질문 키워드를 넣으세요.",
    },
    {
      key: "meta-description",
      label: "meta description",
      passed: Boolean(result.metaDescription) && descLen >= 40 && descLen <= 170,
      weight: 10,
      detail: result.metaDescription ? `${descLen}자: “${truncate(result.metaDescription, 80)}”` : "meta description 없음",
      hint: "40~160자로 “무엇을·어디서·누구에게”를 구체적으로 적으세요. AI 검색 스니펫의 씨앗이 됩니다.",
    },
    {
      key: "og-image",
      label: "og:image 공유 그림",
      passed: Boolean(result.ogImage),
      weight: 10,
      detail: result.ogImage ? `og:image: ${truncate(result.ogImage)}` : "og:image 없음",
      hint: "1200×630 공유 이미지를 og:image로 지정하세요. 링크 미리보기의 완성도를 좌우합니다.",
    },
    {
      key: "og-basic",
      label: "og:title · og:description",
      passed: Boolean(result.ogTitle && result.ogDescription),
      weight: 5,
      detail: result.ogTitle || result.ogDescription ? `og:title ${result.ogTitle ? "있음" : "없음"} · og:description ${result.ogDescription ? "있음" : "없음"}` : "Open Graph 제목·설명 없음",
      hint: "og:title·og:description을 페이지마다 그 내용에 맞게 쓰세요.",
    },
    {
      key: "canonical",
      label: "canonical 대표 주소",
      passed: Boolean(result.canonical),
      weight: 5,
      detail: result.canonical ? `canonical: ${truncate(result.canonical)}` : "canonical 없음",
      hint: "같은 내용이 여러 주소로 열리면 대표 주소를 canonical로 알려 주세요.",
    },
    {
      key: "viewport",
      label: "viewport 모바일 설정",
      passed: result.hasViewport,
      weight: 8,
      detail: result.hasViewport ? "width=device-width 설정 확인" : "viewport 메타 없음",
      hint: "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">를 넣어야 모바일에서 제대로 보입니다.",
    },
    {
      key: "lang",
      label: "html lang 언어",
      passed: Boolean(result.lang),
      weight: 4,
      detail: result.lang ? `lang=\"${result.lang}\"` : "lang 속성 없음",
      hint: "한국어 페이지면 <html lang=\"ko\">를 지정하세요.",
    },
    {
      key: "json-ld",
      label: "JSON-LD 구조화 데이터",
      passed: result.jsonLdBlocks > 0,
      weight: 12,
      detail:
        result.jsonLdBlocks > 0
          ? `${result.jsonLdBlocks}개 블록 · 유형: ${result.jsonLdTypes.slice(0, 6).join(", ") || "유형 판독 실패"}`
          : "application/ld+json 스크립트 없음",
      hint: "FAQPage·LocalBusiness/Service JSON-LD를 <head>에 넣으세요. 아래 패치 JSON-LD를 복사하면 됩니다.",
    },
    {
      key: "faq",
      label: "FAQ 구조 (질문·답변)",
      passed: result.faqQuestionCount > 0,
      weight: 12,
      detail: result.faqQuestionCount > 0 ? `질문 ${result.faqQuestionCount}개 확인 (JSON-LD 또는 물음표 소제목)` : "FAQPage·Q&A 소제목 없음",
      hint: "AI가 실제로 묻는 질문을 그대로 소제목·FAQ로 넣으면 답변에 인용될 확률이 가장 크게 오릅니다.",
    },
    {
      key: "entity-schema",
      label: "업체·서비스 스키마",
      passed: result.hasLocalBusiness || result.hasService || result.hasOrganization,
      weight: 8,
      detail: `LocalBusiness/Service ${result.hasLocalBusiness || result.hasService ? "있음" : "없음"} · Organization ${result.hasOrganization ? "있음" : "없음"}`,
      hint: "가게면 LocalBusiness(주소·전화·영업시간), 서비스면 Service 스키마로 사실 정보를 고정하세요.",
    },
    {
      key: "h1",
      label: "h1 제목 1개",
      passed: result.h1.length === 1,
      weight: 6,
      detail: result.h1.length === 1 ? `h1: “${truncate(result.h1[0])}”` : `h1 ${result.h1.length}개`,
      hint: "페이지당 h1은 하나로 두고, 핵심 질문·브랜드·업종을 담으세요.",
    },
    {
      key: "img-alt",
      label: "이미지 alt 설명",
      passed: result.imgCount === 0 || altRatio >= 0.5,
      weight: 5,
      detail: result.imgCount === 0 ? "이미지 없음" : `이미지 ${result.imgCount}개 중 alt ${result.imgAltCount}개 (${Math.round(altRatio * 100)}%)`,
      hint: "메뉴·시술 사진 등 이미지에 구체적인 alt를 달아 주세요.",
    },
    {
      key: "content-depth",
      label: "본문 분량",
      passed: result.textLength >= 600,
      weight: 5,
      detail: `본문 텍스트 ${fmtInt(result.textLength)}자`,
      hint: "질문에 답하는 문단을 600자 이상으로 갖추면 발췌될 재료가 충분해집니다.",
    },
  ];
}

function summarize(checks: { passed: boolean; label: string }[], score: number): string {
  const failed = checks.filter((c) => !c.passed).map((c) => c.label);
  if (failed.length === 0) return `페이지 GEO 준비도 ${score}/100 — 점검 항목 13개를 모두 갖췄습니다.`;
  return `페이지 GEO 준비도 ${score}/100 — 보완 필요: ${failed.slice(0, 5).join(", ")}${failed.length > 5 ? ` 외 ${failed.length - 5}` : ""}`;
}

/** URL을 크롤해 페이지 자체의 GEO 준비 상태를 검사한다. diagnosis가 주어지면 GenRank 데이터와 결합한다. */
export async function inspectSite(rawUrl: string, diagnosis?: DiagnosisResponse): Promise<SiteAuditResult> {
  const requested = rawUrl.trim();
  const fetchedAt = new Date().toISOString();
  const started = Date.now();

  const base: Omit<SiteAuditResult, "checks" | "score" | "summary"> = {
    ok: false,
    requestedUrl: requested,
    finalUrl: null,
    host: null,
    status: null,
    fetchedAt,
    elapsedMs: 0,
    bytes: 0,
    contentType: null,
    error: null,
    title: null,
    titleLength: 0,
    metaDescription: null,
    metaDescriptionLength: 0,
    ogTitle: null,
    ogDescription: null,
    ogImage: null,
    twitterCard: null,
    canonical: null,
    robots: null,
    lang: null,
    hasViewport: false,
    h1: [],
    h2Count: 0,
    h3Count: 0,
    imgCount: 0,
    imgAltCount: 0,
    jsonLdBlocks: 0,
    jsonLdTypes: [],
    faqQuestionCount: 0,
    hasLocalBusiness: false,
    hasService: false,
    hasOrganization: false,
    textLength: 0,
    textPreview: "",
  };

  let url: URL;
  try {
    url = normalizeSiteUrl(requested);
  } catch (err) {
    const message = err instanceof SiteAuditError ? err.message : "주소 형식이 올바르지 않습니다.";
    const fail = { ...base, error: message, elapsedMs: Date.now() - started };
    const checks = buildOnPageChecks(fail);
    return { ...fail, checks, score: 0, summary: message };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let current = url;
    let response: Response | null = null;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
      await assertPublicHost(current);
      response = await fetch(current, {
        redirect: "manual",
        signal: controller.signal,
        headers: { "User-Agent": UA, Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "Accept-Language": "ko-KR,ko;q=0.9,en;q=0.6" },
        cache: "no-store",
      });
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get("location");
        if (!location) break;
        const next = new URL(location, current);
        if (next.protocol !== "http:" && next.protocol !== "https:") {
          throw new SiteAuditError("INVALID_REDIRECT", "허용되지 않는 주소로 이동(리다이렉트)합니다.");
        }
        current = next;
        continue;
      }
      break;
    }
    if (!response) throw new SiteAuditError("NO_RESPONSE", "응답을 받지 못했습니다.");
    if (response.status >= 300 && response.status < 400) {
      throw new SiteAuditError("TOO_MANY_REDIRECTS", "리다이렉트가 4회를 넘어 페이지를 열 수 없습니다.");
    }

    const contentType = response.headers.get("content-type");
    const bytes = await readLimited(response, MAX_BYTES);
    const finalUrl = current.toString();
    const host = current.hostname.replace(/^www\./i, "").toLowerCase();

    if (response.status >= 400) {
      const fail = {
        ...base,
        finalUrl,
        host,
        status: response.status,
        bytes: bytes.length,
        contentType,
        error: `페이지가 HTTP ${response.status}로 응답했습니다.${response.status === 403 ? " 사이트가 자동 크롤을 막고 있을 수 있어요." : ""}`,
        elapsedMs: Date.now() - started,
      };
      const checks = buildOnPageChecks(fail);
      return { ...fail, checks, score: 0, summary: fail.error };
    }
    if (contentType && !/text\/html|application\/xhtml/i.test(contentType)) {
      const fail = { ...base, finalUrl, host, status: response.status, bytes: bytes.length, contentType, error: "HTML 페이지가 아닙니다(content-type 불일치).", elapsedMs: Date.now() - started };
      const checks = buildOnPageChecks(fail);
      return { ...fail, checks, score: 0, summary: fail.error };
    }

    const html = decodeBytes(bytes, contentType);
    const parsed = parseHtmlPage(html);
    const result = {
      ...base,
      ok: true,
      finalUrl,
      host,
      status: response.status,
      bytes: bytes.length,
      contentType,
      elapsedMs: Date.now() - started,
      title: parsed.title,
      titleLength: parsed.title?.length ?? 0,
      metaDescription: parsed.metaDescription,
      metaDescriptionLength: parsed.metaDescription?.length ?? 0,
      ogTitle: parsed.ogTitle,
      ogDescription: parsed.ogDescription,
      ogImage: parsed.ogImage,
      twitterCard: parsed.twitterCard,
      canonical: parsed.canonical,
      robots: parsed.robots,
      lang: parsed.lang,
      hasViewport: parsed.hasViewport,
      h1: parsed.h1,
      h2Count: parsed.h2Count,
      h3Count: parsed.h3Count,
      imgCount: parsed.imgCount,
      imgAltCount: parsed.imgAltCount,
      jsonLdBlocks: parsed.jsonLdBlocks,
      jsonLdTypes: parsed.jsonLdTypes,
      faqQuestionCount: parsed.faqQuestionCount,
      hasLocalBusiness: parsed.hasLocalBusiness,
      hasService: parsed.hasService,
      hasOrganization: parsed.hasOrganization,
      textLength: parsed.text.length,
      textPreview: parsed.text.slice(0, 400),
    };
    const checks = buildOnPageChecks(result);
    const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);
    const baseResult: SiteAuditResult = { ...result, checks, score, summary: summarize(checks, score) };
    return diagnosis ? joinSiteAuditWithGenrank(baseResult, diagnosis, parsed.text) : baseResult;
  } catch (err) {
    let message = "페이지를 불러오지 못했습니다. 주소를 확인하거나 잠시 후 다시 시도해 주세요.";
    if (err instanceof SiteAuditError) message = err.message;
    else if ((err as Error)?.name === "AbortError") message = "페이지 응답이 8초 안에 오지 않아 크롤을 중단했습니다(느린 응답).";
    else {
      const cause = (err as { cause?: { code?: string } })?.cause?.code;
      if (cause === "ENOTFOUND") message = "도메인 주소를 찾지 못했습니다. 주소 철자를 확인해 주세요.";
      else if (cause === "ECONNREFUSED") message = "사이트가 연결을 거부했습니다.";
      else if (cause === "ETIMEDOUT") message = "사이트 응답 시간이 초과됐습니다(8초).";
    }
    const fail = { ...base, error: message, elapsedMs: Date.now() - started };
    const checks = buildOnPageChecks(fail);
    return { ...fail, checks, score: 0, summary: message };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * URL 크롤 결과에 GenRank 데이터를 결합한다.
 * - AI가 인용한 출처 도메인 목록에 내 도메인이 있는지
 * - GenRank 활성 질문을 내 페이지가 답하고 있는지
 * - AI 최다 인용 유형과 내 페이지 구조(FAQ·스키마) 대조
 */
export function joinSiteAuditWithGenrank(audit: SiteAuditResult, diagnosis: DiagnosisResponse, fullText?: string): SiteAuditResult {
  if (!audit.ok || !audit.host) return audit;
  const host = audit.host;
  const citationsDomains = [...diagnosis.citations.domains].sort((a, b) => b.responses - a.responses);
  const totalResponses = citationsDomains.reduce((sum, d) => sum + d.responses, 0);
  const matchedIndex = citationsDomains.findIndex((x) => {
    const domain = x.domain.toLowerCase().replace(/^www\./, "");
    return domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`);
  });
  const matched = matchedIndex >= 0 ? citationsDomains[matchedIndex] : null;

  const questionItems = matchQuestionsForText(
    diagnosis,
    [audit.title ?? "", audit.metaDescription ?? "", audit.h1.join(" "), fullText ?? audit.textPreview].join("\n"),
  );
  const questionHits: SiteAuditQuestionHit[] = questionItems.map((item) => ({
    slug: item.slug,
    text: item.text,
    covered: item.covered,
    keywords: item.keywords,
    matched: item.matched,
    missing: item.missing,
  }));
  const questionCovered = questionHits.filter((q) => q.covered).length;
  const questionTotal = questionHits.length;
  const topType = [...diagnosis.citations.types].filter((t) => t.responses > 0).sort((a, b) => b.share - a.share)[0] ?? null;
  const topDomains = citationsDomains.slice(0, 4).map((d) => ({ domain: d.domain, responses: d.responses, typeLabel: d.typeLabel }));

  const facts: string[] = [];
  const domainLine = matched
    ? `AI가 인용한 출처 ${fmtInt(totalResponses)}건 중 ${host}은 ${matched.responses}건(질문 ${matched.questions}개 · ${matched.models}개 AI 모델) 등장 — 인용 도메인 ${matchedIndex + 1}위.`
    : `AI가 인용한 출처 ${fmtInt(totalResponses)}건(도메인 ${citationsDomains.length}개)에 ${host}은(는) 아직 0건입니다.`;
  facts.push(domainLine);
  facts.push(
    `GenRank 활성 질문 ${questionTotal}개 중 ${questionCovered}개를 이 페이지의 제목·메타·본문·JSON-LD에서 확인했습니다${
      questionTotal - questionCovered > 0
        ? ` — 빠진 질문: ${questionHits
            .filter((q) => !q.covered)
            .slice(0, 3)
            .map((q) => `“${q.text.length > 26 ? `${q.text.slice(0, 26)}…` : q.text}”`)
            .join(", ")}`
        : " — 모든 활성 질문의 키워드가 페이지에 있습니다."
    }.`,
  );
  facts.push(
    `AI 최다 인용 유형은 ${topType ? `${topType.label}(${fmtPct(topType.share)})` : "–"} — 이 페이지에는 FAQ 구조가 ${audit.faqQuestionCount > 0 ? `${audit.faqQuestionCount}문항 있음` : "없음"}, 업체·서비스 스키마는 ${
      audit.hasLocalBusiness || audit.hasService || audit.hasOrganization ? "있음" : "없음"
    }, JSON-LD는 ${audit.jsonLdBlocks > 0 ? `${audit.jsonLdBlocks}개(${audit.jsonLdTypes.slice(0, 4).join(", ")})` : "없음"}입니다.`,
  );
  facts.push(
    `AI가 실제로 인용한 상위 도메인은 ${topDomains.map((d) => `${d.domain} ${d.responses}건`).join(" · ")} — 내 도메인(${host})과 겹치는 곳은 ${
      matched ? `${matched.domain} 1곳` : "없습니다"
    }.`,
  );

  const checks = [
    {
      key: "question-coverage",
      label: "GenRank 활성 질문 커버리지",
      passed: questionTotal > 0 && questionCovered / questionTotal >= 0.5,
      detail: `${questionTotal}개 질문 중 ${questionCovered}개 커버 (${questionTotal > 0 ? Math.round((questionCovered / questionTotal) * 100) : 0}%)`,
    },
    {
      key: "cited-domain",
      label: "AI 인용 출처 도메인 포함",
      passed: Boolean(matched),
      detail: matched ? `${matched.responses}건 인용 · 도메인 ${matchedIndex + 1}위` : `인용 출처 ${citationsDomains.length}개 도메인에 없음`,
    },
    {
      key: "faq-vs-type",
      label: "최다 인용 유형 대비 FAQ 구조",
      passed: audit.faqQuestionCount > 0,
      detail: `최다 인용 유형 ${topType?.label ?? "–"} · FAQ ${audit.faqQuestionCount}문항`,
    },
  ];

  const joined: SiteAuditJoined = {
    questionTotal,
    questionCovered,
    questionHits,
    domain: {
      host,
      inCitations: Boolean(matched),
      responses: matched?.responses ?? 0,
      questions: matched?.questions ?? 0,
      models: matched?.models ?? 0,
      citationsTotalResponses: totalResponses,
      citationsDomainCount: citationsDomains.length,
      rank: matched ? matchedIndex + 1 : null,
    },
    topCitationDomains: topDomains,
    topTypeLabel: topType?.label ?? null,
    topTypeShare: topType?.share ?? null,
    facts,
    checks,
  };

  return { ...audit, joined };
}
