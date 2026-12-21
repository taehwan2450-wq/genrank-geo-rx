import type { SampleBundle } from "@/lib/types";
import restaurantBrands from "./services-restaurant-brands.json";
import dental from "./services-health-dental.json";
import studyCafes from "./places-study-cafes.json";
import ecommerce from "./software-ecommerce-platforms.json";

/**
 * 예시 4개 업종의 GenRank API v2 응답 스냅샷 (2026-12-21 캡처).
 * 서버 라우트에서만 읽으며, 무료 API 키의 분당 호출 한도 안에서 원클릭 예시를
 * 즉시 보여주기 위한 데모용 캐시다. 그 외 업종·브랜드는 항상 실시간 API를 호출한다.
 */
export const SAMPLE_BUNDLES: Record<string, SampleBundle> = {
  "services-restaurant-brands": restaurantBrands as unknown as SampleBundle,
  "services-health-dental": dental as unknown as SampleBundle,
  "places-study-cafes": studyCafes as unknown as SampleBundle,
  "software-ecommerce-platforms": ecommerce as unknown as SampleBundle,
};
