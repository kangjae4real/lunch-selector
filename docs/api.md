# REST API

식당 데이터를 관리하기 위한 간단한 Express REST API. 봇과 동일한 `restaurantService`/SQLite를 공유하므로, 여기서 등록한 식당이 즉시 봇 추천에 반영된다.

- Base URL: `http://localhost:${API_PORT}` (기본 `3000`)
- 요청/응답 본문은 모두 JSON (`Content-Type: application/json`)

## 엔드포인트 요약

| 메서드 | 경로                          | 설명      |
| ------ | ----------------------------- | --------- |
| GET    | `/health`                     | 헬스체크  |
| GET    | `/restaurants`                | 전체 목록 |
| GET    | `/restaurants/random?count=3` | 랜덤 N개  |
| POST   | `/restaurants`                | 식당 등록 |
| PUT    | `/restaurants/:id`            | 식당 수정 |
| DELETE | `/restaurants/:id`            | 식당 삭제 |

---

### `GET /health`

```json
// 200 OK
{ "status": "ok" }
```

### `GET /restaurants`

전체 식당 목록을 반환한다.

```json
// 200 OK
[
  {
    "id": 1,
    "name": "할매국밥",
    "category": "한식",
    "mood_tags": "국물,따뜻,혼밥,해장",
    "price_range": "₩",
    "distance_min": 5,
    "description": "진한 돼지국밥 한 그릇으로 속을 든든하게",
    "created_at": "2026-06-09 04:30:00"
  }
]
```

### `GET /restaurants/random?count=3`

랜덤하게 `count`개(기본 3, 최대 10)를 반환한다. 봇의 `/lunch`와 동일한 로직.

```json
// 200 OK
[ { "id": 3, "name": "매운짬뽕", ... }, { "id": 6, ... }, { "id": 1, ... } ]
```

### `POST /restaurants`

식당을 등록한다. `name`은 필수, 나머지는 선택.

```json
// 요청 본문
{
  "name": "할매국밥",
  "category": "한식",
  "mood_tags": "국물,따뜻,혼밥,해장",
  "price_range": "₩",
  "distance_min": 5,
  "description": "진한 돼지국밥 한 그릇으로 속을 든든하게"
}
```

```json
// 201 Created — 생성된 레코드 반환
{ "id": 9, "name": "할매국밥", "category": "한식", ... }
```

### `PUT /restaurants/:id`

식당을 수정한다. 전달된 필드만 업데이트한다(부분 수정 허용).

```json
// 요청 본문
{ "price_range": "₩₩", "distance_min": 6 }
```

```json
// 200 OK — 수정된 레코드 반환
{ "id": 9, "name": "할매국밥", "price_range": "₩₩", "distance_min": 6, ... }
```

### `DELETE /restaurants/:id`

```json
// 200 OK
{ "deleted": true, "id": 9 }
```

---

## 에러 응답 형식

모든 에러는 아래 형태로 통일한다.

```json
{ "error": "메시지" }
```

| 상태 코드 | 상황                                             |
| --------- | ------------------------------------------------ |
| 400       | 잘못된 입력 (예: `name` 누락, `count` 범위 초과) |
| 404       | 존재하지 않는 `id`                               |
| 500       | 서버 내부 오류                                   |

## 구현 메모

- 라우트(`src/api/routes/restaurants.ts`)는 얇게 유지하고, 실제 동작은 `restaurantService`에 위임한다(`docs/architecture.md`).
- 입력 검증은 라우트 단에서 최소한으로(필수 필드, 타입, `count` 범위) 수행한다.
- 인증/인가는 1차 범위 밖. 로컬/내부망 사용을 전제로 한다.

## 관련 문서

- 아키텍처: `docs/architecture.md`
- 데이터 모델: `docs/database.md`
