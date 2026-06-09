# 🍽️ lunch-selector

점심 메뉴를 추천해주는 Slack Bot. DB에 등록된 식당 중에서 골라줍니다.

- **랜덤 추천** — 등록된 식당 중 랜덤으로 3개를 뽑아 추천
- **무드 추천** — "오늘의 무드"를 적으면 Gemini가 분석해 무드에 맞는 식당을 추천

## 기능

| 기능      | 사용 방법                                                        |
| --------- | ---------------------------------------------------------------- |
| 랜덤 추천 | `/lunch` 슬래시 커맨드, 또는 텍스트 없이 봇 멘션/DM              |
| 무드 추천 | 봇 멘션/DM에 무드를 적기 (예: `@봇 비 오는 날 따끈한 국물 땡겨`) |
| 식당 관리 | REST API로 식당 등록/수정/삭제 (`docs/api.md`)                   |

## 기술 스택

- **언어/런타임**: TypeScript (ESM) on Node.js (18+) — `tsx`로 직접 실행(빌드 단계 없음) · 패키지 매니저 **pnpm**
- **Slack**: `@slack/bolt` — Socket Mode (공개 URL 불필요)
- **API**: Express
- **DB**: SQLite 파일(`data/lunch.db`) via `better-sqlite3`
- **LLM**: Gemini `gemini-3.1-flash-lite` via `@google/genai`
- **품질 도구**: ESLint(typescript-eslint + import 정렬) · Prettier(`printWidth: 120`)

## 디렉토리 구조

```
src/
  index.ts            # 진입점 (Bolt + Express 동시 부트스트랩)
  config.ts           # env 로드/검증
  types.ts            # 도메인 공유 타입 (Restaurant 등)
  db/                 # SQLite 연결, 스키마, 시드
  services/           # restaurantService, geminiService (핵심 로직)
  slack/              # Bolt 앱, 커맨드/이벤트 핸들러, 포맷터
  api/                # Express 앱, 식당 라우트
data/lunch.db         # SQLite 파일 (gitignore)
tsconfig.json         # TypeScript 설정
docs/                 # 설계 문서
```

자세한 설계는 [`docs/`](docs/) 하위 문서를 참고하세요 ([architecture](docs/architecture.md) · [database](docs/database.md) · [api](docs/api.md) · [slack-bot](docs/slack-bot.md) · [gemini-mood](docs/gemini-mood.md) · [setup](docs/setup.md) · [testing](docs/testing.md)).

직접 돌려보며 테스트하려면 **[docs/testing.md](docs/testing.md)** 의 단계별 가이드를 따르세요.

---

## 🚀 처음 세팅하기

새 환경에서 봇을 처음 띄울 때 아래 순서를 그대로 따르세요.

### 1. 사전 준비

- **Node.js 18+**
- **pnpm** — 미설치 시 `npm install -g pnpm` 또는 `corepack enable pnpm`
- **Slack 워크스페이스** + 앱 생성 권한
- **Gemini API 키** — [Google AI Studio](https://aistudio.google.com/)에서 발급 (무료 플랜 가능)

### 2. 의존성 설치

```bash
pnpm install
```

> `better-sqlite3`(SQLite)와 `esbuild`(tsx) 등 네이티브 모듈은 설치 시 컴파일된다. 빌드 허용 목록은 `pnpm-workspace.yaml`(`allowBuilds`)에 커밋되어 있어 자동으로 빌드된다. 만약 pnpm 버전에 따라 빌드 스크립트 승인 안내가 뜨면 `pnpm approve-builds`를 실행하면 된다.

### 3. Slack 앱 설정

[api.slack.com/apps](https://api.slack.com/apps)에서 앱을 만든 뒤:

1. **Socket Mode** 활성화 (Settings → Socket Mode → On)
2. **App-Level Token** 생성 — `connections:write` 스코프 → `xapp-...` (→ `SLACK_APP_TOKEN`)
3. **Bot Token Scopes** 추가 (OAuth & Permissions):
   - `commands` — 슬래시 커맨드
   - `app_mentions:read` — 멘션 수신
   - `chat:write` — 메시지 전송
   - `im:history` — DM 내용 읽기
4. 워크스페이스에 설치 → **Bot User OAuth Token** `xoxb-...` (→ `SLACK_BOT_TOKEN`)
5. **Event Subscriptions** → Subscribe to bot events: `app_mention`, `message.im`
6. **Slash Commands** → `/lunch` 등록 (Socket Mode에서는 Request URL 불필요)

> 자세한 설명: [`docs/slack-bot.md`](docs/slack-bot.md)

### 4. 환경변수 설정

`.env.example`을 복사해 `.env`를 만들고 값을 채웁니다.

```bash
cp .env.example .env
```

```bash
SLACK_BOT_TOKEN=xoxb-...        # Bot User OAuth Token
SLACK_APP_TOKEN=xapp-...        # App-Level Token (connections:write)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.1-flash-lite   # ⚠️ 실제 ID는 Google AI 문서로 확인 (아래 주의 참고)
API_PORT=3000
DB_PATH=./data/lunch.db
```

> ⚠️ **`GEMINI_MODEL` 모델 ID 확인 필요**
> `gemini-3.1-flash-lite`는 검증되지 않은 값입니다. [Google AI 모델 목록](https://ai.google.dev/gemini-api/docs/models)에서 최신 ID를 확인하세요. 무드 추천 호출이 실패하면 이 값을 가장 먼저 의심하면 됩니다. (실패해도 봇은 랜덤 추천으로 동작합니다.)

### 5. DB 시드

식당 예시 데이터를 넣습니다. (`data/lunch.db`가 없으면 자동 생성)

```bash
pnpm seed
```

### 6. 실행

```bash
pnpm dev        # 개발 (코드 변경 시 자동 재시작)
# 또는
pnpm start      # 프로덕션
```

실행되면:

- Slack에서 `/lunch` 또는 봇 멘션/DM으로 추천을 받을 수 있습니다.
- `http://localhost:3000/restaurants`로 식당 데이터를 관리할 수 있습니다.

---

## 명령어

```bash
pnpm install     # 의존성 설치
pnpm seed        # DB 초기화 + 시드 데이터
pnpm dev         # 봇 + API 실행 (코드 변경 시 자동 재시작)
pnpm start       # 봇 + API 실행 (프로덕션)
pnpm typecheck   # tsc --noEmit 타입 검증
pnpm lint        # ESLint (lint:fix로 자동 수정)
pnpm format      # Prettier 포맷 (format:check로 검사만)
```

## 식당 관리 (REST API)

| 메서드 | 경로                          | 설명                     |
| ------ | ----------------------------- | ------------------------ |
| GET    | `/health`                     | 헬스체크                 |
| GET    | `/restaurants`                | 전체 목록                |
| GET    | `/restaurants/random?count=3` | 랜덤 N개                 |
| POST   | `/restaurants`                | 등록 (body: `name` 필수) |
| PUT    | `/restaurants/:id`            | 수정                     |
| DELETE | `/restaurants/:id`            | 삭제                     |

예시:

```bash
curl -X POST http://localhost:3000/restaurants \
  -H "Content-Type: application/json" \
  -d '{"name":"할매국밥","category":"한식","mood_tags":"국물,따뜻,해장","price_range":"₩","distance_min":5,"description":"진한 돼지국밥"}'
```

전체 스펙: [`docs/api.md`](docs/api.md)

## 주의사항

- `.env`와 `data/*.db`는 **커밋하지 않습니다** (`.gitignore`에 포함).
- Gemini가 반환한 식당 id는 DB 존재 여부를 검증한 뒤 사용합니다. 무드 분석 실패 시 자동으로 랜덤 추천으로 fallback합니다.
- 인증/인가는 적용되어 있지 않습니다. REST API는 로컬/내부망 사용을 전제로 합니다.
