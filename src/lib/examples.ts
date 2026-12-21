export type ExamplePreset = {
  key: string;
  label: string;
  brand: string;
  blurb: string;
  icon: string;
};

/**
 * 원클릭 예시 진단 프리셋.
 * key는 src/data/samples/<key>.json 스냅샷과 1:1로 대응한다(서버에서만 읽음).
 */
export const EXAMPLE_PRESETS: ExamplePreset[] = [
  {
    key: "services-restaurant-brands",
    label: "외식 프랜차이즈",
    brand: "버거공방",
    blurb: "맘스터치 · 샐러디 · 버거킹",
    icon: "🍔",
  },
  {
    key: "services-health-dental",
    label: "치과",
    brand: "미소플러스치과",
    blurb: "서울대학교치과병원 · 유디치과",
    icon: "🦷",
  },
  {
    key: "places-study-cafes",
    label: "스터디카페",
    brand: "포커스스터디카페",
    blurb: "Jaksim · 르하임 · TOZ",
    icon: "📚",
  },
  {
    key: "software-ecommerce-platforms",
    label: "이커머스 플랫폼",
    brand: "셀러허브스토어",
    blurb: "스마트스토어 · Cafe24 · Shopify",
    icon: "🛒",
  },
];
