/**
 * GenRank API v2 서버 전용 클라이언트.
 * GENRANK_API_KEY 는 process.env 에서만 읽으며 클라이언트로 전달되지 않는다.
 */

export const GENRANK_BASE = "https://www.genrank.com/api/v2";
export const GENRANK_HOME = "https://www.genrank.com";
export const GENRANK_API_DOC = "https://www.genrank.com/api/v2/docs.md";

export class GenRankError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "GenRankError";
    this.status = status;
    this.code = code;
  }
}

type QueryValue = string | number | boolean | undefined | null;

type CacheEntry = { expires: number; data: unknown };

const cache = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();
const MAX_CACHE_ENTRIES = 250;

export const TTL = {
  categories: 30 * 60 * 1000,
  categoryData: 10 * 60 * 1000,
  entitySearch: 10 * 60 * 1000,
  questions: 10 * 60 * 1000,
};

export function hasApiKey(): boolean {
  return Boolean(process.env.GENRANK_API_KEY && process.env.GENRANK_API_KEY.trim().length > 0);
}

function remember(key: string, data: unknown, expires: number) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { expires, data });
}

function friendlyError(status: number, code: string, upstreamMessage: string): GenRankError {
  if (status === 429) {
    return new GenRankError(
      429,
      code || "RATE_LIMITED",
      "GenRank API 호출 한도(무료 키: 분당 10회)에 도달했습니다. 약 1분 뒤 다시 시도해 주세요.",
    );
  }
  if (status === 401) {
    return new GenRankError(401, code || "UNAUTHORIZED", "GenRank API 키가 유효하지 않습니다. 서버 환경변수 GENRANK_API_KEY를 확인해 주세요.");
  }
  if (status === 403) {
    return new GenRankError(403, code || "FORBIDDEN", "이 GenRank API 키로는 해당 데이터에 접근할 수 없습니다.");
  }
  if (status === 404) {
    return new GenRankError(404, code || "NOT_FOUND", "GenRank에서 해당 업종 데이터를 찾을 수 없습니다.");
  }
  if (status >= 500) {
    return new GenRankError(503, code || "UPSTREAM_UNAVAILABLE", "GenRank API가 일시적으로 응답하지 않습니다. 잠시 후 다시 시도해 주세요.");
  }
  return new GenRankError(status, code || "UPSTREAM_ERROR", upstreamMessage || "GenRank API 요청에 실패했습니다.");
}

export async function genrankGet<T>(
  path: string,
  params: Record<string, QueryValue> = {},
  options: { ttlMs?: number; skipLanguage?: boolean } = {},
): Promise<T> {
  const apiKey = process.env.GENRANK_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new GenRankError(
      500,
      "MISSING_API_KEY",
      "서버에 GenRank API 키(GENRANK_API_KEY)가 설정되어 있지 않습니다.",
    );
  }

  const url = new URL(GENRANK_BASE + path);
  if (!options.skipLanguage) url.searchParams.set("language", "ko");
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    url.searchParams.set(k, String(v));
  }

  const cacheKey = url.toString();
  const now = Date.now();
  const hit = cache.get(cacheKey);
  if (hit && hit.expires > now) {
    return hit.data as T;
  }

  const pending = inflight.get(cacheKey);
  if (pending) {
    return pending as Promise<T>;
  }

  const ttl = options.ttlMs ?? TTL.categoryData;
  const promise = (async () => {
    let response: Response;
    try {
      response = await fetch(cacheKey, {
        headers: {
          Authorization: `Bearer ${apiKey.trim()}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
      });
    } catch {
      throw new GenRankError(504, "UPSTREAM_UNREACHABLE", "GenRank API에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.");
    }

    let body: unknown = null;
    try {
      body = await response.json();
    } catch {
      body = null;
    }

    if (!response.ok) {
      const errBody = (body ?? {}) as { error?: string; code?: string };
      throw friendlyError(response.status, errBody.code ?? "", errBody.error ?? "");
    }
    if (body && typeof body === "object" && "error" in body) {
      const errBody = body as { error?: string; code?: string };
      throw friendlyError(400, errBody.code ?? "", errBody.error ?? "");
    }

    remember(cacheKey, body, Date.now() + ttl);
    return body as T;
  })().finally(() => {
    inflight.delete(cacheKey);
  });

  inflight.set(cacheKey, promise);
  return promise;
}

export function toErrorResponse(error: unknown): Response {
  if (error instanceof GenRankError) {
    const status =
      error.status === 429
        ? 429
        : error.status === 401 || error.status === 403
          ? 502
          : error.status === 404
            ? 404
            : error.status >= 500 && error.status < 600
              ? 502
              : 400;
    const headers: Record<string, string> = { "Cache-Control": "no-store" };
    if (error.status === 429) headers["Retry-After"] = "60";
    return Response.json(
      {
        ok: false,
        error: error.message,
        code: error.code,
        ...(error.status === 429 ? { retryAfterSeconds: 60 } : {}),
      },
      { status, headers },
    );
  }
  console.error("Unexpected GenRank route error:", error instanceof Error ? error.message : String(error));
  return Response.json(
    { ok: false, error: "진단 처리 중 예상하지 못한 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.", code: "INTERNAL_ERROR" },
    { status: 500, headers: { "Cache-Control": "no-store" } },
  );
}
