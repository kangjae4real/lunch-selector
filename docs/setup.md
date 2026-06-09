# 설치 및 실행

## 사전 준비

- **Node.js** 18 이상 (`better-sqlite3` 호환)
- **pnpm** — 미설치 시 `npm install -g pnpm` 또는 `corepack enable pnpm`
- **Slack 워크스페이스** + 앱 생성 권한 (토큰 발급, `docs/slack-bot.md`)
- **Gemini API 키** — [Google AI Studio](https://aistudio.google.com/)에서 발급 (무료 플랜 가능)

## 의존성

```bash
pnpm add @slack/bolt @slack/types express better-sqlite3 @google/genai dotenv
pnpm add -D typescript tsx @types/node @types/express @types/better-sqlite3 \
  eslint @eslint/js typescript-eslint eslint-plugin-import-x eslint-config-prettier globals prettier
```

> 이미 `package.json`에 의존성이 정의되어 있으므로, 클론 후에는 `pnpm install`만 실행하면 된다.

| 패키지                     | 용도                                 |
| -------------------------- | ------------------------------------ |
| `@slack/bolt`              | Slack 봇 (Socket Mode)               |
| `@slack/types`             | Block Kit 타입(`KnownBlock`)         |
| `express`                  | REST API                             |
| `better-sqlite3`           | SQLite (동기 API)                    |
| `@google/genai`            | Gemini 호출                          |
| `dotenv`                   | `.env` 로드                          |
| `typescript` / `tsx` (dev) | 타입체크 / TS 직접 실행(빌드 불필요) |
| `@types/*` (dev)           | Node·Express·better-sqlite3 타입     |
| `eslint` 외 (dev)          | 린트 + import 정렬 + Prettier 연동   |

## 환경변수 (`.env`)

`.env.example`을 복사해 `.env`를 만들고 값을 채운다.

```bash
# Slack (docs/slack-bot.md 참고)
SLACK_BOT_TOKEN=xoxb-...        # Bot User OAuth Token
SLACK_APP_TOKEN=xapp-...        # App-Level Token (connections:write)

# Gemini (docs/gemini-mood.md 참고)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.1-flash-lite   # 실제 ID는 Google AI 문서로 확인

# 서버 / DB
API_PORT=3000
DB_PATH=./data/lunch.db
```

`src/config.ts`에서 필수값(`SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`, `GEMINI_API_KEY`)이 없으면 시작 시 에러를 던지도록 검증한다.

## `package.json` scripts

소스는 TypeScript(ESM)이며 `tsx`로 직접 실행한다. 별도의 컴파일/`dist` 단계는 없고, 타입 검증은 `tsc --noEmit`(= `pnpm typecheck`)로 한다.

```json
{
  "scripts": {
    "start": "tsx src/index.ts",
    "dev": "tsx watch src/index.ts",
    "seed": "tsx src/db/seed.ts",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "format": "prettier --write .",
    "format:check": "prettier --check ."
  }
}
```

## 실행 순서

```bash
# 1. 의존성 설치
pnpm install

# 2. 환경변수 설정
cp .env.example .env   # 값 채우기

# 3. DB 초기화 + 시드 데이터 삽입
pnpm seed

# 4. 실행 (Bolt Socket Mode + Express API 동시 구동)
pnpm dev
```

실행되면:

- Slack에서 `/lunch` 또는 봇 멘션/DM으로 추천을 받을 수 있다 (`docs/slack-bot.md`)
- `http://localhost:3000/restaurants` 로 식당 데이터를 관리할 수 있다 (`docs/api.md`)

## `.gitignore`

```
node_modules/
data/*.db
.env
dist/
*.tsbuildinfo
```

> SQLite 파일(`data/lunch.db`)과 `.env`(토큰/키)는 절대 커밋하지 않는다.

## 관련 문서

- 아키텍처: `docs/architecture.md`
- Slack 토큰/스코프: `docs/slack-bot.md`
- Gemini 키/모델: `docs/gemini-mood.md`
