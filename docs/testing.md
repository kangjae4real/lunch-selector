# 테스트 가이드

봇을 직접 돌려보며 확인하는 방법을 단계별로 정리한다. **외부 계정 없이 가능한 검증(Level 0)** → **Slack/Gemini 연동 실사용 테스트(Level 1)** 순서로 진행하면 된다.

---

## Level 0 — 외부 계정 없이 (코드/DB 검증)

토큰 없이 바로 확인할 수 있는 것들. 변경 후 가장 먼저 돌려보면 좋다.

```bash
pnpm install      # 의존성 설치 (better-sqlite3 / esbuild 네이티브 빌드 자동)
pnpm typecheck    # 타입 에러 0 확인
pnpm lint         # 린트 통과 확인
pnpm seed         # data/lunch.db 생성 + 예시 식당 8개 삽입
```

`pnpm seed`는 Slack/Gemini 토큰이 필요 없다(`DB_PATH`만 사용). 출력에서 `8개 식당 시드 완료.` 또는 `이미 N개...건너뜁니다.`가 보이면 DB는 정상이다.

> ⚠️ 봇 본체(`pnpm dev`/`pnpm start`)는 부팅 시 `SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`, `GEMINI_API_KEY`를 **필수로 검증**하므로, 토큰 없이 실행하면 즉시 종료된다. 실제 동작 테스트는 Level 1로 간다.

---

## Level 1 — Slack + Gemini 실사용 테스트

### 1. Slack 앱 만들기 (토큰 발급)

[api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → _From scratch_ → 워크스페이스 선택.

1. **Socket Mode** 켜기: 좌측 _Settings → Socket Mode → Enable_
   - 이때 App-Level Token 생성 창이 뜬다. 스코프 `connections:write` 추가 → 토큰 `xapp-...` 복사 → `SLACK_APP_TOKEN`
2. **봇 권한**: _Features → OAuth & Permissions → Scopes → Bot Token Scopes_ 에 추가
   - `commands` (슬래시 커맨드)
   - `app_mentions:read` (멘션 수신)
   - `chat:write` (메시지 전송)
   - `im:history` (DM 내용 읽기)
3. **이벤트 구독**: _Features → Event Subscriptions → Enable_ → _Subscribe to bot events_ 에 추가
   - `app_mention`
   - `message.im`
4. **슬래시 커맨드**: _Features → Slash Commands → Create New Command_
   - Command: `/lunch`, 나머지 설명은 자유 (Socket Mode라 Request URL 불필요)
5. **DM 허용**: _Features → App Home → Show Tabs → Messages Tab_ 켜고, 그 아래 **"Allow users to send Slash commands and messages from the messages tab"** 체크 (이게 꺼져 있으면 DM이 안 됨)
6. **워크스페이스에 설치**: _Settings → Install App → Install to Workspace_ → 설치 후 **Bot User OAuth Token** `xoxb-...` 복사 → `SLACK_BOT_TOKEN`

> 스코프나 이벤트를 나중에 바꾸면 **다시 Install/Reinstall** 해야 적용된다.

### 2. Gemini API 키

[Google AI Studio](https://aistudio.google.com/) → **Get API key** → 키 발급(무료 플랜 가능) → `GEMINI_API_KEY`

### 3. `.env` 작성

```bash
cp .env.example .env
```

```bash
SLACK_BOT_TOKEN=xoxb-...        # Bot User OAuth Token
SLACK_APP_TOKEN=xapp-...        # App-Level Token (connections:write)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-3.1-flash-lite   # ⚠️ 아래 "모델 ID 확인" 참고
API_PORT=3000
DB_PATH=./data/lunch.db
```

### 4. 실행

```bash
pnpm seed     # (아직 안 했다면) DB 시드
pnpm dev      # 봇 + API 실행, 코드 변경 시 자동 재시작
```

성공하면 콘솔에 다음이 보인다.

```
⚡️ Slack 봇이 Socket Mode로 실행 중입니다.
🌐 REST API가 http://localhost:3000 에서 실행 중입니다.
```

`invalid_auth` 에러로 종료되면 → `SLACK_BOT_TOKEN`/`SLACK_APP_TOKEN`을 다시 확인.

---

## 무엇을 어떻게 확인하나

### A. REST API (Slack 없이 터미널에서 바로)

봇이 떠 있는 상태에서 다른 터미널로:

```bash
# 헬스체크
curl http://localhost:3000/health
# → {"status":"ok"}

# 전체 목록
curl http://localhost:3000/restaurants

# 랜덤 3개
curl "http://localhost:3000/restaurants/random?count=3"

# 식당 등록
curl -X POST http://localhost:3000/restaurants \
  -H "Content-Type: application/json" \
  -d '{"name":"테스트국밥","category":"한식","mood_tags":"국물,해장","price_range":"₩","distance_min":4,"description":"테스트용"}'

# 수정 (위 응답의 id 사용)
curl -X PUT http://localhost:3000/restaurants/9 \
  -H "Content-Type: application/json" \
  -d '{"description":"수정됨"}'

# 삭제
curl -X DELETE http://localhost:3000/restaurants/9
```

검증 포인트: 잘못된 입력도 확인해본다.

- `POST`에 `name` 빼면 → `400 {"error":"name은 필수입니다."}`
- `random?count=99` → `400 {"error":"count는 1~10 사이여야 합니다."}`
- 없는 id로 `PUT`/`DELETE` → `404`

### B. 슬래시 커맨드 `/lunch`

Slack 아무 채널에서 `/lunch` 입력 → 랜덤 식당 3개가 Block Kit 카드로 온다.

### C. 멘션 (채널)

1. 봇을 채널에 초대: 채널에서 `/invite @봇이름`
2. **텍스트 없이** `@봇이름` → 랜덤 추천
3. **무드 텍스트와 함께** `@봇이름 비 오는 날 따끈한 국물 땡겨` → Gemini가 고른 추천 + `추천 이유` 표시

### D. DM (다이렉트 메시지)

봇과의 DM 창에서:

- 빈 멘션처럼 그냥 인사/아무 텍스트 → 무드로 해석해 추천
- `오늘 좀 우울해, 든든한 거` 같은 무드 → 무드 추천

> DM이 반응 없으면 1번 항목의 **Messages Tab 허용 + `message.im` 이벤트 + `im:history` 스코프**를 다시 확인.

---

## 무드 추천이 이상할 때 (Gemini)

무드 추천은 실패 시 **조용히 랜덤 추천으로 fallback** 하도록 설계돼 있다(`docs/gemini-mood.md`). 그래서 "무드를 적었는데 그냥 랜덤 같다" 싶으면 Gemini 호출이 실패하고 있는 것이다. 봇 콘솔 로그를 본다.

```
[gemini] fallback to random: <원인>
```

가장 흔한 원인은 **모델 ID**다.

### ⚠️ 모델 ID 확인

`GEMINI_MODEL=gemini-3.1-flash-lite`는 **검증되지 않은 값**이다. [Google AI 모델 목록](https://ai.google.dev/gemini-api/docs/models)에서 실제 사용 가능한 ID를 확인하고 `.env`의 `GEMINI_MODEL`을 교체한다. (예: `gemini-2.0-flash-lite` 등 — 문서의 최신 값을 따른다.)

빠르게 키/모델만 따로 확인하려면:

```bash
curl "https://generativelanguage.googleapis.com/v1beta/models?key=$GEMINI_API_KEY"
```

응답의 `models[].name`에서 사용 가능한 모델 이름을 확인할 수 있다.

---

## 빠른 체크리스트

| 증상                                                | 확인할 곳                                         |
| --------------------------------------------------- | ------------------------------------------------- |
| 부팅 직후 종료 (`환경변수 ... 설정되지 않았습니다`) | `.env`의 3개 필수 토큰/키                         |
| `invalid_auth`로 종료                               | `SLACK_BOT_TOKEN` / `SLACK_APP_TOKEN`             |
| `/lunch` 무반응                                     | Slash Command 등록 + 앱 재설치                    |
| 멘션 무반응                                         | 봇을 채널에 초대(`/invite`), `app_mention` 이벤트 |
| DM 무반응                                           | Messages Tab 허용, `message.im` + `im:history`    |
| 무드인데 랜덤처럼 보임                              | 봇 콘솔 `[gemini] fallback` 로그 → 모델 ID        |
| 식당이 안 뜸                                        | `pnpm seed` 실행 여부, `DB_PATH`                  |

## 관련 문서

- 설치/환경변수: `docs/setup.md`
- Slack 앱 상세: `docs/slack-bot.md`
- Gemini 무드: `docs/gemini-mood.md`
- REST API 스펙: `docs/api.md`
