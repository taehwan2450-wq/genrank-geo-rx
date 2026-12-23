import { revalidateTag } from "next/cache";
import { DOOR_RANKINGS_TAG } from "@/lib/door-rankings";

/**
 * 주 1회 순위 갱신 트리거 (vercel.json crons: 매주 월요일 00:00 UTC = 09:00 KST).
 * 캐시 태그만 무효화한다. 다음 요청에서 서버가 GenRank API v2 rankings를 다시 읽고,
 * 실패하면 저장본 스냅샷을 그대로 쓴다. 방문자 화면에는 아무 오류도 나타나지 않는다.
 */
export async function GET() {
  revalidateTag(DOOR_RANKINGS_TAG, "max");
  return Response.json(
    {
      ok: true,
      tag: DOOR_RANKINGS_TAG,
      schedule: "0 0 * * 1 (UTC) = 매주 월요일 09:00 KST",
      at: new Date().toISOString(),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
