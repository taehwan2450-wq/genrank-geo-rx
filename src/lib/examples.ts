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
  /**
   * 예시 페이지에서만 쓰는 구체적인 예시 사실 값.
   * 예시 패치(JSON-LD·원고·FAQ 답변)가 [도로명 주소]·[핵심 강점 1] 같은 빈 자리표시자로 보이지 않고
   * 실제 업종에 맞는 값을 채운 모습으로 보이도록 한다.
   * (사용자가 직접 입력한 초안의 패치에는 쓰지 않는다 — 그때는 [대괄호] 안내가 유지된다.)
   */
  facts: ExampleFacts;
};

export interface ExampleFacts {
  /** 예시 홈페이지 주소 */
  url: string;
  /** 짧은 지역 표기 (예: "서울 강남") */
  region: string;
  /** 도로명 주소 */
  streetAddress: string;
  /** 시·구 단위 지역 (JSON-LD addressLocality) */
  locality: string;
  /** 대표 전화번호 (예시용) */
  telephone: string;
  /** 영업시간 */
  openingHours: string;
  /** 예약·문의 방법 */
  contact: string;
  /** JSON-LD priceRange용 가격대 */
  priceRange: string;
  /** 원고·답변용 가격·이용 문구 */
  price: string;
  /** 대표 서비스·메뉴 */
  service: string;
  strength1: string;
  strength2: string;
  /** 비교·선택 기준 */
  choiceCriteria: string;
  otherCriteria: string;
  differentiator1: string;
  differentiator2: string;
  /** 한 문장 차별 포인트 */
  differentiatorPoint: string;
  /** 1위 경쟁사의 특징 (비교 문장용) */
  competitorStrength: string;
  /** 대상 고객 */
  audience: string;
  /** 주차·이용 안내 */
  parking: string;
}

/**
 * 원클릭 예시 프리셋.
 * key는 src/data/samples/<key>.json 스냅샷과 1:1로 대응한다(서버에서만 읽음).
 * draft는 "발행 직전 평범한 소개글" 수준으로 두어, 채점 후 패치(JSON-LD·원고)가 실제로 무엇을 더하는지 보여준다.
 * facts는 예시 페이지에서만 쓰는 구체적인 예시 값이다(가상의 예시 브랜드·예시 주소·예시 전화번호).
 */
export const EXAMPLE_PRESETS: ExamplePreset[] = [
  {
    key: "services-health-dental",
    label: "치과",
    brand: "미소플러스치과",
    blurb: "서울대학교치과병원 · 유디치과",
    icon: "",
    draftTitle: "치과 홈페이지 소개글",
    draft:
      "미소플러스치과는 서울 강남에서 임플란트와 교정 치료를 제공하는 치과입니다. 쾌적한 진료 환경과 친절한 상담으로 많은 분께 사랑받고 있습니다. 진료 시간은 평일 오전 10시부터 오후 7시까지이며, 주말에도 일부 진료를 진행합니다. 궁금한 점은 전화로 문의해 주세요.",
    facts: {
      url: "https://misoplus-dental.example",
      region: "서울 강남",
      streetAddress: "서울 강남구 테헤란로 152",
      locality: "서울특별시 강남구",
      telephone: "02-555-0142",
      openingHours: "평일 10:00–19:00 · 토 10:00–14:00 (일요일 휴무)",
      contact: "02-555-0142 · 네이버 예약",
      priceRange: "임플란트 120만 원~ · 투명교정 350만 원~",
      price: "임플란트 120만 원부터 · 투명교정 350만 원부터 (상담 후 확정)",
      service: "임플란트·투명교정·충치 치료",
      strength1: "서울대 치과대학 출신 원장 3인 협진",
      strength2: "임플란트 1,200건 이상 시술·5년 보증",
      choiceCriteria: "치료 성공률·사후관리",
      otherCriteria: "가격과 내원 거리",
      differentiator1: "임플란트 5년 보증",
      differentiator2: "토요일 오전 진료",
      differentiatorPoint: "임플란트 5년 보증과 토요일 오전 진료",
      competitorStrength: "대학병원급 장비와 전공의 협진",
      audience: "첫 임플란트를 고민하는 강남 직장인·지역 주민",
      parking: "건물 지하주차장 1시간 무료",
    },
  },
  {
    key: "services-restaurant-brands",
    label: "외식 프랜차이즈",
    brand: "버거공방",
    blurb: "맘스터치 · 샐러디 · 버거킹",
    icon: "",
    draftTitle: "수제버거 브랜드 소개글",
    draft:
      "버거공방은 수제 버거를 만드는 외식 프랜차이즈입니다. 신선한 재료와 두툼한 패티로 든든한 한 끼를 제공합니다. 매장에서 직접 구운 번을 사용하며, 포장과 배달도 가능합니다. 지점 위치와 영업시간은 홈페이지에서 확인할 수 있습니다.",
    facts: {
      url: "https://burger-gongbang.example",
      region: "부산 서면",
      streetAddress: "부산 부산진구 중앙대로 680",
      locality: "부산광역시 부산진구",
      telephone: "051-555-0187",
      openingHours: "매일 11:00–22:00 (라스트오더 21:30)",
      contact: "051-555-0187 · 배달의민족·쿠팡이츠",
      priceRange: "수제버거 8,900원~ · 세트 12,900원~",
      price: "수제버거 단품 8,900원부터 · 세트 12,900원부터",
      service: "수제 버거·치즈 감자튀김·수제 에이드",
      strength1: "매장에서 직접 구운 번",
      strength2: "100% 국내산 소고기 패티",
      choiceCriteria: "패티 두께와 재료",
      otherCriteria: "가격과 배달 속도",
      differentiator1: "매일 아침 직접 구운 번",
      differentiator2: "부산 서면 직영 매장 운영",
      differentiatorPoint: "매일 아침 직접 구운 번과 직영 매장 운영",
      competitorStrength: "전국 가맹점 네트워크와 가격",
      audience: "점심·야식으로 수제버거를 찾는 부산 서면 직장인·학생",
      parking: "인근 공영주차장 30분 주차 지원",
    },
  },
  {
    key: "places-study-cafes",
    label: "스터디카페",
    brand: "포커스스터디카페",
    blurb: "Jaksim · 르하임 · TOZ",
    icon: "",
    draftTitle: "스터디카페 소개글",
    draft:
      "포커스스터디카페는 조용하고 집중이 잘 되는 스터디카페입니다. 1인 좌석과 스터디룸을 갖추고 있어 시험 기간에 많은 학생이 찾습니다. 이용권은 시간제와 정기권을 운영하며, 깨끗한 시설과 쾌적한 환경을 자랑합니다.",
    facts: {
      url: "https://focus-study.example",
      region: "서울 홍대",
      streetAddress: "서울 마포구 양화로 160",
      locality: "서울특별시 마포구",
      telephone: "02-555-0233",
      openingHours: "24시간 연중무휴 (매주 월요일 05:00–07:00 정기 소독)",
      contact: "02-555-0233 · 카카오톡 채널",
      priceRange: "시간권 1시간 2,500원~ · 30일 정기권 129,000원",
      price: "시간권 1시간 2,500원부터 · 30일 정기권 129,000원",
      service: "1인 좌석·스터디룸·노트북 좌석",
      strength1: "1인 좌석 120석·스터디룸 6실",
      strength2: "콘센트·와이파이·리클라이너 좌석 완비",
      choiceCriteria: "좌석 간격과 소음",
      otherCriteria: "정기권 가격",
      differentiator1: "좌석마다 개별 조명·콘센트",
      differentiator2: "24시간 연중무휴 운영",
      differentiatorPoint: "좌석별 개별 조명·콘센트와 24시간 운영",
      competitorStrength: "낮은 시간권 가격과 지점 수",
      audience: "시험·자격증을 준비하는 홍대 대학생·취업준비생",
      parking: "건물 주차장 2시간 무료",
    },
  },
  {
    key: "software-ecommerce-platforms",
    label: "이커머스 플랫폼",
    brand: "셀러허브스토어",
    blurb: "스마트스토어 · Cafe24 · Shopify",
    icon: "",
    draftTitle: "이커머스 플랫폼 서비스 소개글",
    draft:
      "셀러허브스토어는 온라인 판매를 시작하는 분들을 위한 이커머스 플랫폼입니다. 상품 등록부터 정산까지 한 번에 관리할 수 있는 대시보드를 제공합니다. 초보자도 쉽게 사용할 수 있도록 다양한 안내 자료를 준비하고 있습니다. 요금제는 월정액과 수수료 구조로 운영됩니다.",
    facts: {
      url: "https://sellerhub-store.example",
      region: "전국 온라인",
      streetAddress: "서울 구로구 디지털로 285",
      locality: "서울특별시 구로구",
      telephone: "02-555-0410",
      openingHours: "평일 10:00–18:00 (온라인 신청 24시간)",
      contact: "02-555-0410 · 카카오톡 상담",
      priceRange: "월정액 39,000원~ · 판매 수수료 2.5%",
      price: "월정액 39,000원부터 · 판매 수수료 2.5%",
      service: "스마트스토어·오픈마켓 입점 대행·정산 대시보드",
      strength1: "상품 등록·정산 대시보드",
      strength2: "전담 매니저 1:1 온보딩",
      choiceCriteria: "정산 주기와 수수료",
      otherCriteria: "입점 채널 수",
      differentiator1: "스마트스토어·쿠팡·네이버쇼핑 동시 관리",
      differentiator2: "정산 대시보드 무료 제공",
      differentiatorPoint: "여러 판매 채널을 한 대시보드에서 관리",
      competitorStrength: "큰 거래처와 물류 연동",
      audience: "온라인 판매를 처음 시작하는 1인 셀러·소상공인",
      parking: "오프라인 방문 상담은 예약제",
    },
  },
];

export function findExamplePreset(key: string | null | undefined): ExamplePreset | undefined {
  if (!key) return undefined;
  return EXAMPLE_PRESETS.find((preset) => preset.key === key);
}

/**
 * 설명·템플릿 문장 안의 [대괄호] 자리표시자를 예시 브랜드의 구체적인 값으로 바꾼다.
 * (예시 페이지 전용 — 사용자가 직접 입력한 초안의 패치에는 쓰지 않는다.)
 * '[대괄호]'처럼 자리표시자 자체를 설명하는 표현은 그대로 둔다.
 */
export function fillBracketFacts(text: string, facts: ExampleFacts): string {
  const replaced = text.replace(/\[([^\]]+)\]/g, (match, rawKey: string) => {
    const key = rawKey.trim();
    if (key === "대괄호") return match;
    const rules: [RegExp, string][] = [
      [/^핵심 강점 1/, facts.strength1],
      [/^핵심 강점 2/, facts.strength2],
      [/^차별점 1/, facts.differentiator1],
      [/^차별점 2/, facts.differentiator2],
      [/^차별 포인트/, facts.differentiatorPoint],
      [/^차별점$/, facts.differentiatorPoint],
      [/^경쟁사 강점/, facts.competitorStrength],
      [/^경쟁사와 다른 점/, facts.strength2],
      [/^고객 유형 A/, facts.competitorStrength],
      [/^고객 유형 B/, facts.audience],
      [/^장점 1/, facts.competitorStrength],
      [/^장점 2/, `브랜드 인지도`],
      [/^기준 1/, facts.choiceCriteria],
      [/^기준 2/, facts.otherCriteria],
      [/^강점 1/, facts.strength1],
      [/^강점 2/, facts.strength2],
      [/^대표 메뉴·시술·서비스|^대표 서비스/, facts.service],
      [/^가격·영업시간·대표 메뉴\/시술/, `${facts.price} · ${facts.openingHours} · ${facts.service}`],
      [/^가격 또는 시작가|^가격표 또는 시작가|^가격·요금제|^가격대/, facts.price],
      [/^가격·위치·예약/, `${facts.price} · ${facts.streetAddress} · ${facts.contact}`],
      [/^가격·위치/, `${facts.price} · ${facts.streetAddress}`],
      [/^가격·이용/, facts.price],
      [/^비교 기준·가격·후기/, `${facts.choiceCriteria}·가격·후기`],
      [/^주차·이용 안내/, facts.parking],
      [/^도로명 주소|^주소/, facts.streetAddress],
      [/^지역·지점|^지역/, facts.region],
      [/^영업시간|^진료 시간/, facts.openingHours],
      [/^전화번호·예약 링크|^전화번호·예약|^전화번호·링크|^예약·문의 방법|^예약·문의|^전화번호/, facts.contact],
      [/^대상 고객/, facts.audience],
      [/^선택 기준/, facts.choiceCriteria],
      [/^다른 기준/, facts.otherCriteria],
      [/^AI가 인용하는 채널/, "네이버 플레이스·블로그"],
    ];
    for (const [pattern, value] of rules) {
      if (pattern.test(key)) return value;
    }
    return match;
  });
  return naturalizeKoreanParticles(replaced);
}

function hasBatchimWord(word: string): boolean {
  const clean = word.replace(/[^가-힣a-zA-Z0-9]/g, "");
  if (!clean) return false;
  const code = clean.charCodeAt(clean.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

/** 일반 템플릿의 ‘미소플러스치과은(는)’처럼 둘 다 적어 둔 조사를 실제 받침에 맞춰 하나로 고른다. */
export function naturalizeKoreanParticles(text: string): string {
  return text
    .replace(/([가-힣A-Za-z0-9]+)은\(는\)/g, (_, word: string) => `${word}${hasBatchimWord(word) ? "은" : "는"}`)
    .replace(/([가-힣A-Za-z0-9]+)과\(와\)/g, (_, word: string) => `${word}${hasBatchimWord(word) ? "과" : "와"}`)
    .replace(/([가-힣A-Za-z0-9]+)을\(를\)/g, (_, word: string) => `${word}${hasBatchimWord(word) ? "을" : "를"}`)
    .replace(/([가-힣A-Za-z0-9]+)이\(가\)/g, (_, word: string) => `${word}${hasBatchimWord(word) ? "이" : "가"}`);
}
