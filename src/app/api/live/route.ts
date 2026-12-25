import { revalidateTag } from "next/cache";
import { connection } from "next/server";
import { LIVE_AUDIT_TAG, fetchLiveAudit } from "@/lib/live-audit";

/**
 * 실시간 답변 집계 API — 화면의 「다시 불러오기」 버튼이 호출한다.
 *
 * - `fetchLiveAudit()` 는 Next 데이터 캐시를 거치지 않고 GenRank API v2
 *   `GET /questions/results?slugs=...&language=ko` 를 지금 다시 읽는다
 *   (genrank.ts 의 10분 TTL 메모리 캐시·주차 변경 무효화는 그대로 거침).
 * - 성공하면 `door-live-audit` 태그를 무효화해 다음 SSR 요청도 새 값으로 그린다.
 * - 실패·빈 응답이면 숫자를 지어내지 않고 `{ ok:false, error, fallbackWeekShort }` 를 그대로 돌려준다.
 * - 응답에는 GENRANK_API_KEY 나 원문 전체를 담지 않는다(집계 숫자·측정 주·시각만).
 */
export async function GET() {
  await connection();
  const result = await fetchLiveAudit();
  if (result.ok && result.source === "live") {
    try {
      revalidateTag(LIVE_AUDIT_TAG, "max");
    } catch {
      /* 캐시 무효화 실패는 응답 자체를 막지 않는다 */
    }
  }
  return Response.json(result, {
    status: 200,
    headers: { "Cache-Control": "no-store" },
  });
}
