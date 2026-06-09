// 프로젝트 전역에서 공유하는 도메인 타입

export interface Restaurant {
  id: number;
  name: string;
  category: string | null;
  mood_tags: string | null;
  price_range: string | null;
  distance_min: number | null;
  description: string | null;
  created_at: string;
}

// 무드 추천 결과: 식당 정보 + 추천 이유(선택)
export interface RecommendedRestaurant extends Restaurant {
  reason?: string;
}

// 식당 생성/수정 입력. 생성 시 name은 필수이며 런타임에서 검증한다.
export interface RestaurantInput {
  name?: string;
  category?: string | null;
  mood_tags?: string | null;
  price_range?: string | null;
  distance_min?: number | null;
  description?: string | null;
}

// Gemini가 반환하는 추천 항목
export interface MoodRecommendation {
  id: number;
  reason: string;
}
