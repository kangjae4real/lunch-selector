# 데이터베이스

SQLite 파일을 파일시스템에 저장한다(`data/lunch.db`). 접근은 `better-sqlite3`(동기 API)로 하며, `src/db/index.ts`가 연결 싱글톤과 스키마 초기화를 담당한다.

## 테이블: `restaurants`

| 컬럼           | 타입    | 제약                      | 설명                                            |
| -------------- | ------- | ------------------------- | ----------------------------------------------- |
| `id`           | INTEGER | PRIMARY KEY AUTOINCREMENT | 식당 ID                                         |
| `name`         | TEXT    | NOT NULL                  | 식당 이름                                       |
| `category`     | TEXT    |                           | 한식/중식/일식/양식/분식 등                     |
| `mood_tags`    | TEXT    |                           | 무드 키워드, 쉼표 구분 (예: `"국물,따뜻,혼밥"`) |
| `price_range`  | TEXT    |                           | 가격대 (예: `"₩"`, `"₩₩"`, `"₩₩₩"`)             |
| `distance_min` | INTEGER |                           | 도보 소요 분                                    |
| `description`  | TEXT    |                           | 한 줄 설명 (Gemini 무드 매칭에 활용)            |
| `created_at`   | TEXT    | DEFAULT CURRENT_TIMESTAMP | 등록 시각                                       |

### DDL (`src/db/schema.sql`)

```sql
CREATE TABLE IF NOT EXISTS restaurants (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  category      TEXT,
  mood_tags     TEXT,
  price_range   TEXT,
  distance_min  INTEGER,
  description   TEXT,
  created_at    TEXT DEFAULT CURRENT_TIMESTAMP
);
```

## 스키마 설계 메모

- **`mood_tags`는 정규화하지 않고 쉼표 문자열로 단순화한다.** 식당 수가 소규모이고, Gemini가 무드 매칭 시 `mood_tags`뿐 아니라 `category`/`description`(자연어)도 함께 보기 때문에 별도 태그 테이블/조인이 불필요하다. 규모가 커지면 `tags` 테이블로 분리하면 된다.
- 무드 추천 1차 구현은 후보 식당 전체를 Gemini에 넘긴다. 식당이 많아지면 `category`/`mood_tags`로 SQL 선필터 후 전달하는 방식으로 확장한다(`docs/gemini-mood.md` 대안 참고).

## 주요 쿼리

```sql
-- 랜덤 N개 (기본 3개)
SELECT * FROM restaurants ORDER BY RANDOM() LIMIT 3;

-- 무드 추천용 후보 목록 (id, name, category, mood_tags, description)
SELECT id, name, category, mood_tags, description FROM restaurants;

-- Gemini가 반환한 id 검증 + 상세 조회
SELECT * FROM restaurants WHERE id IN (?, ?, ?);
```

## 시드 데이터 (`src/db/seed.ts`)

초기 동작 확인용 예시 데이터. `pnpm seed`로 삽입한다.

| name         | category | mood_tags             | price_range | distance_min | description                             |
| ------------ | -------- | --------------------- | ----------- | ------------ | --------------------------------------- |
| 할매국밥     | 한식     | 국물,따뜻,혼밥,해장   | ₩           | 5            | 진한 돼지국밥 한 그릇으로 속을 든든하게 |
| 스시마루     | 일식     | 깔끔,신선,특별한날    | ₩₩₩         | 8            | 오마카세 분위기의 정갈한 초밥집         |
| 매운짬뽕     | 중식     | 얼큰,스트레스,자극적  | ₩₩          | 6            | 불맛 가득한 매운 짬뽕 전문              |
| 파스타공방   | 양식     | 데이트,분위기,가벼움  | ₩₩          | 10           | 햇살 좋은 창가의 생면 파스타            |
| 김밥천국     | 분식     | 빠름,간편,혼밥,가성비 | ₩           | 3            | 빠르고 든든한 분식 한 끼                |
| 샐러드볼     | 양식     | 가벼움,건강,다이어트  | ₩₩          | 7            | 신선한 채소 위주의 가벼운 점심          |
| 화로구이     | 한식     | 든든,회식,고기        | ₩₩₩         | 12           | 팀 회식에 어울리는 숯불 고기            |
| 베트남쌀국수 | 아시안   | 국물,따뜻,깔끔,해장   | ₩₩          | 9            | 향긋한 육수의 쌀국수 한 그릇            |

> 시드 데이터는 예시이며, 실제 운영 시 REST API(`docs/api.md`)나 직접 INSERT로 식당을 등록한다.

## 관련 문서

- 아키텍처: `docs/architecture.md`
- API: `docs/api.md`
- Gemini 무드 추천: `docs/gemini-mood.md`
