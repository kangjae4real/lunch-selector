# 아키텍처

점심 추천 Slack Bot의 전체 구조와 컴포넌트 책임을 정의한다.

## 개요

하나의 Node.js(TypeScript) 프로세스가 **두 개의 진입점**을 동시에 띄운다. 소스는 모두 TypeScript(ESM)이며, `tsx`로 직접 실행한다(별도 빌드 단계 없음).

1. **Slack Bot** — `@slack/bolt` (Socket Mode). 슬래시 커맨드와 멘션/DM 처리.
2. **REST API** — Express. 식당 데이터 CRUD 관리.

두 진입점은 모두 **공통 서비스 레이어(`src/services`)** 를 호출하고, 서비스 레이어만 DB에 접근한다.

```
                 ┌─────────────────────────────────────────┐
                 │            src/index.ts (부트스트랩)        │
                 │  - Bolt App(Socket Mode) 시작              │
                 │  - Express API 서버 시작                    │
                 └───────────────┬─────────────┬─────────────┘
                                 │             │
              ┌──────────────────▼──┐      ┌───▼──────────────────┐
              │  src/slack (Bolt)    │      │  src/api (Express)   │
              │  - /lunch 슬래시     │      │  - 식당 CRUD REST    │
              │  - app_mention/DM    │      │                      │
              └─────────┬───────────┘      └──────────┬───────────┘
                        │   공통 서비스 레이어 호출       │
              ┌─────────▼──────────────────────────────▼─────────┐
              │              src/services                          │
              │  restaurantService  (랜덤 N개 / 조회 / CRUD)        │
              │  geminiService      (무드 분석 → 추천 식당 선정)     │
              └──────────────────────┬────────────────────────────┘
                                     │
                          ┌──────────▼──────────┐
                          │  src/db (SQLite)     │
                          │  better-sqlite3      │
                          │  data/lunch.db (FS)  │
                          └──────────────────────┘
```

## 핵심 원칙

- **얇은 핸들러, 두꺼운 서비스**: Slack 핸들러와 Express 라우트는 입력 파싱 → 서비스 호출 → 응답 포맷팅만 한다. 비즈니스 로직(랜덤 추출, 무드 분석, DB 접근)은 모두 `services/`에 둔다.
- **단일 DB 공유**: 봇과 API가 같은 `restaurantService`, 같은 SQLite 파일을 사용한다. API로 등록한 식당이 즉시 봇 추천에 반영된다.
- **LLM은 격리**: Gemini 호출은 `geminiService`에만 존재한다. 실패해도 봇은 랜덤 추천으로 degrade한다(`docs/gemini-mood.md` 참고).

## 컴포넌트 책임

| 컴포넌트                            | 책임                                              |
| ----------------------------------- | ------------------------------------------------- |
| `src/index.ts`                      | env 검증 후 Bolt와 Express를 함께 부트스트랩      |
| `src/config.ts`                     | 환경변수 로드/검증, 설정 객체 노출                |
| `src/types.ts`                      | 도메인 공유 타입(`Restaurant` 등)                 |
| `src/db/index.ts`                   | `better-sqlite3` 연결 싱글톤, 스키마 초기화       |
| `src/services/restaurantService.ts` | 랜덤 N개 추출, 조회, CRUD                         |
| `src/services/geminiService.ts`     | 무드 텍스트 → 추천 식당 id 선정                   |
| `src/slack/*`                       | Bolt 앱 구성, 커맨드/이벤트 핸들러, 메시지 포맷터 |
| `src/api/*`                         | Express 앱, 식당 라우트                           |

## 디렉토리 구조

```
src/
  index.ts              # 진입점 (Bolt + Express 동시 부트스트랩)
  config.ts             # env 로드/검증
  types.ts              # 도메인 공유 타입 (Restaurant 등)
  db/
    index.ts            # better-sqlite3 연결 (싱글톤)
    schema.sql          # 테이블 DDL
    seed.ts             # 초기 식당 데이터 시드
  services/
    restaurantService.ts
    geminiService.ts
  slack/
    app.ts              # Bolt App(Socket Mode) 구성
    commands.ts         # /lunch 핸들러
    events.ts           # app_mention / message(DM) 핸들러
    format.ts           # Slack Block Kit 메시지 포맷터
  api/
    server.ts           # Express 앱
    routes/restaurants.ts
data/
  lunch.db              # SQLite 파일 (gitignore)
tsconfig.json           # TypeScript 설정
docs/                   # 설계 문서 (이 폴더)
CLAUDE.md               # 프로젝트 요약 + 문서 안내
```

## 데이터 흐름

### 랜덤 추천 (`/lunch`)

`Slack /lunch` → `commands.ts` → `restaurantService.getRandom(3)` → `format.ts` → Slack 응답

### 무드 추천 (멘션/DM에 텍스트)

`Slack mention` → `events.ts` → `restaurantService.listCandidates()` → `geminiService.recommendByMood(mood, candidates)` → id 검증 후 `restaurantService.getByIds()` → `format.ts` → Slack 응답

## 관련 문서

- 데이터 모델: `docs/database.md`
- REST API: `docs/api.md`
- Slack 연동: `docs/slack-bot.md`
- Gemini 무드 추천: `docs/gemini-mood.md`
- 설치/실행: `docs/setup.md`
