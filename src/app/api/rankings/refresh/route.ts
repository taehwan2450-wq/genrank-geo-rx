import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { DOOR_RANKINGS_TAG } from "@/lib/door-rankings";
import { LIVE_AUDIT_TAG } from "@/lib/live-audit";

/**
 * 주 1회 순위 갱신 트리거 (vercel.json crons: 매주 월요일 00:00 UTC = 09:00 KST).
 *
 * 인증: `Authorization: Bearer ${CRON_SECRET}` (Vercel Cron 공식 규격 — Vercel Cron은
 * CRON_SECRET 환경변수가 설정돼 있으면 이 헤더를 자동으로 붙여 보낸다).
 * - CRON_SECRET 이 설정돼 있지 않으면 무인증 실행이 뚫리지 않도록 항상 401 (fail-closed).
 * - 헤더가 없거나 값이 다르면 401. 비밀값은 타이밍 안전 비교로만 확인한다.
 *
 * 통과하면 캐시 태그만 무효화한다. 다음 요청에서 서버가 GenRank API v2 rankings를 다시 읽고,
 * 응답에 없는 제품만 저장본 스냅샷을 그대로 쓴다. 방문자 화면에는 아무 오류도 나타나지 않는다.
 */

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false; // fail-closed: CRON_SECRET 미설정이면 아무도 실행할 수 없다
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(header, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store", "WWW-Authenticate": "Bearer" } },
    );
  }
  revalidateTag(DOOR_RANKINGS_TAG, "max");
  revalidateTag(LIVE_AUDIT_TAG, "max");
  return Response.json(
    {
      ok: true,
      tag: DOOR_RANKINGS_TAG,
      tags: [DOOR_RANKINGS_TAG, LIVE_AUDIT_TAG],
      schedule: "0 0 * * 1 (UTC) = 매주 월요일 09:00 KST",
      at: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
