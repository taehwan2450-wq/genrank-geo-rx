export type ExamplePreset = {
  key: string;
  label: string;
  brand: string;
  blurb: string;
  icon: string;
  /** 원클릭 예시 초안 제목 */
  draftTitle: string;
  /** 원클릭 예시 초안 (패치 전 · 일부러 질문·구조 갭이 있는 실제적인 초안) */
  draft: string;
};

/**
 * 원클릭 예시 프리셋.
 * key는 src/data/samples/<key>.json 스냅샷과 1:1로 대응한다(서버에서만 읽음).
 * draft는 "발행 직전 평범한 소개글" 수준으로 두어, 채점 후 패치(JSON-LD·원고)가 실제로 무엇을 더하는지 보여준다.
 */
export const EXAMPLE_PRESETS: ExamplePreset[] = [
  {
    key: "services-health-dental",
    label: "치과",
    brand: "미소플러스치과",
    blurb: "서울대학교치과병원 · 유디치과",
    icon: "🦷",
    draftTitle: "치과 홈페이지 소개글",
    draft:
      "미소플러스치과는 서울 강남에서 임플란트와 교정 치료를 제공하는 치과입니다. 쾌적한 진료 환경과 친절한 상담으로 많은 분께 사랑받고 있습니다. 진료 시간은 평일 오전 10시부터 오후 7시까지이며, 주말에도 일부 진료를 진행합니다. 궁금한 점은 전화로 문의해 주세요.",
  },
  {
    key: "services-restaurant-brands",
    label: "외식 프랜차이즈",
    brand: "버거공방",
    blurb: "맘스터치 · 샐러디 · 버거킹",
    icon: "🍔",
    draftTitle: "수제버거 브랜드 소개글",
    draft:
      "버거공방은 수제 버거를 만드는 외식 프랜차이즈입니다. 신선한 재료와 두툼한 패티로 든든한 한 끼를 제공합니다. 매장에서 직접 구운 번을 사용하며, 포장과 배달도 가능합니다. 지점 위치와 영업시간은 홈페이지에서 확인할 수 있습니다.",
  },
  {
    key: "places-study-cafes",
    label: "스터디카페",
    brand: "포커스스터디카페",
    blurb: "Jaksim · 르하임 · TOZ",
    icon: "📚",
    draftTitle: "스터디카페 소개글",
    draft:
      "포커스스터디카페는 조용하고 집중이 잘 되는 스터디카페입니다. 1인 좌석과 스터디룸을 갖추고 있어 시험 기간에 많은 학생이 찾습니다. 이용권은 시간제와 정기권을 운영하며, 깨끗한 시설과 쾌적한 환경을 자랑합니다.",
  },
  {
    key: "software-ecommerce-platforms",
    label: "이커머스 플랫폼",
    brand: "셀러허브스토어",
    blurb: "스마트스토어 · Cafe24 · Shopify",
    icon: "🛒",
    draftTitle: "이커머스 플랫폼 서비스 소개글",
    draft:
      "셀러허브스토어는 온라인 판매를 시작하는 분들을 위한 이커머스 플랫폼입니다. 상품 등록부터 정산까지 한 번에 관리할 수 있는 대시보드를 제공합니다. 초보자도 쉽게 사용할 수 있도록 다양한 안내 자료를 준비하고 있습니다. 요금제는 월정액과 수수료 구조로 운영됩니다.",
  },
];

export function findExamplePreset(key: string | null | undefined): ExamplePreset | undefined {
  if (!key) return undefined;
  return EXAMPLE_PRESETS.find((preset) => preset.key === key);
}
