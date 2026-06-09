# lunch-selector

점심 메뉴를 추천해주는 Slack Bot. 두 가지 기능을 제공한다.

1. **랜덤 추천** — DB에 등록된 식당 중 랜덤으로 3개를 뽑아 추천 (`/lunch` 또는 텍스트 없는 멘션/DM)
2. **무드 추천** — 멘션/DM에 "오늘의 무드"를 적으면 Gemini가 분석해 무드에 맞는 식당을 추천

## ⚠️ 작업 전 필독

이 프로젝트의 설계는 **`./docs` 하위 문서에 정의되어 있다. 코드를 작성/수정하기 전에 관련 문서를 반드시 읽을 것.**

| 문서                                         | 내용                                                      |
| -------------------------------------------- | --------------------------------------------------------- |
| [docs/architecture.md](docs/architecture.md) | 전체 구조, 디렉토리, 데이터 흐름, 컴포넌트 책임           |
| [docs/database.md](docs/database.md)         | SQLite `restaurants` 테이블 스키마, 시드 데이터, 쿼리     |
| [docs/api.md](docs/api.md)                   | 식당 CRUD REST API 스펙                                   |
| [docs/slack-bot.md](docs/slack-bot.md)       | Slack 앱 설정(Socket Mode), 슬래시/멘션 핸들러, Block Kit |
| [docs/gemini-mood.md](docs/gemini-mood.md)   | Gemini 무드 분석, 프롬프트/structured output, fallback    |
| [docs/setup.md](docs/setup.md)               | 의존성, 환경변수, 실행 방법                               |
| [docs/testing.md](docs/testing.md)           | 직접 돌려보며 테스트하는 단계별 가이드                    |

## 기술 스택

- **언어/런타임**: TypeScript (ESM) on Node.js — `tsx`로 직접 실행, 별도 빌드 단계 없음. 타입 검증은 `tsc --noEmit`.
- **Slack**: `@slack/bolt` (Socket Mode — 공개 URL 불필요)
- **API**: Express
- **DB**: SQLite 파일(`data/lunch.db`) via `better-sqlite3`
- **LLM**: Gemini `gemini-3.1-flash-lite` via `@google/genai`
- **품질 도구**: ESLint(typescript-eslint + import 정렬) · Prettier(`printWidth: 120`)

## 디렉토리 구조 (요약)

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

## 주요 명령어

```bash
pnpm install         # 의존성 설치
cp .env.example .env # 환경변수 설정 (토큰/키 채우기)
pnpm seed            # DB 초기화 + 시드 데이터
pnpm dev             # 봇 + API 실행 (코드 변경 시 자동 재시작)
pnpm start           # 봇 + API 실행 (프로덕션)
pnpm typecheck       # tsc --noEmit 타입 검증
pnpm lint            # ESLint (lint:fix로 자동 수정)
pnpm format          # Prettier 포맷 (format:check로 검사만)
```

## 핵심 규칙

- **소스는 TypeScript(ESM).** 모든 모듈은 `import`/`export`를 쓰고, 상대 import는 확장자 없이 쓴다(`tsx` + `moduleResolution: Bundler`). 도메인 타입은 `src/types.ts`에 모은다.
- **로직은 `src/services/`에, Slack/API 핸들러는 얇게.** 봇과 API는 같은 서비스/DB를 공유한다.
- **Gemini가 반환한 식당 id는 반드시 DB 존재 여부를 검증**한 뒤 사용한다. 무드 분석 실패 시 랜덤 추천으로 graceful degrade.
- **모델 ID(`gemini-3.1-flash-lite`)는 env로 교체 가능**하게 두고, 실제 ID는 Google AI 최신 문서로 확인한다.
- 코드를 수정한 뒤에는 `pnpm typecheck`와 `pnpm lint`가 통과하는지 확인한다.
- `.env`, `data/*.db`는 커밋하지 않는다.
