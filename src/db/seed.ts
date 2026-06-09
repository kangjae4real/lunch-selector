import db from "./index";

import type { RestaurantInput } from "../types";

// 초기 동작 확인용 예시 데이터 (docs/database.md)
const restaurants: RestaurantInput[] = [
  {
    name: "할매국밥",
    category: "한식",
    mood_tags: "국물,따뜻,혼밥,해장",
    price_range: "₩",
    distance_min: 5,
    description: "진한 돼지국밥 한 그릇으로 속을 든든하게",
  },
  {
    name: "스시마루",
    category: "일식",
    mood_tags: "깔끔,신선,특별한날",
    price_range: "₩₩₩",
    distance_min: 8,
    description: "오마카세 분위기의 정갈한 초밥집",
  },
  {
    name: "매운짬뽕",
    category: "중식",
    mood_tags: "얼큰,스트레스,자극적",
    price_range: "₩₩",
    distance_min: 6,
    description: "불맛 가득한 매운 짬뽕 전문",
  },
  {
    name: "파스타공방",
    category: "양식",
    mood_tags: "데이트,분위기,가벼움",
    price_range: "₩₩",
    distance_min: 10,
    description: "햇살 좋은 창가의 생면 파스타",
  },
  {
    name: "김밥천국",
    category: "분식",
    mood_tags: "빠름,간편,혼밥,가성비",
    price_range: "₩",
    distance_min: 3,
    description: "빠르고 든든한 분식 한 끼",
  },
  {
    name: "샐러드볼",
    category: "양식",
    mood_tags: "가벼움,건강,다이어트",
    price_range: "₩₩",
    distance_min: 7,
    description: "신선한 채소 위주의 가벼운 점심",
  },
  {
    name: "화로구이",
    category: "한식",
    mood_tags: "든든,회식,고기",
    price_range: "₩₩₩",
    distance_min: 12,
    description: "팀 회식에 어울리는 숯불 고기",
  },
  {
    name: "베트남쌀국수",
    category: "아시안",
    mood_tags: "국물,따뜻,깔끔,해장",
    price_range: "₩₩",
    distance_min: 9,
    description: "향긋한 육수의 쌀국수 한 그릇",
  },
];

const { c: count } = db.prepare("SELECT COUNT(*) AS c FROM restaurants").get() as { c: number };

if (count > 0) {
  console.log(`이미 ${count}개의 식당이 등록되어 있습니다. 시드를 건너뜁니다.`);
} else {
  const insert = db.prepare(
    `INSERT INTO restaurants (name, category, mood_tags, price_range, distance_min, description)
     VALUES (@name, @category, @mood_tags, @price_range, @distance_min, @description)`,
  );
  const insertMany = db.transaction((rows: RestaurantInput[]) => {
    for (const row of rows) insert.run(row);
  });
  insertMany(restaurants);
  console.log(`${restaurants.length}개 식당 시드 완료.`);
}
