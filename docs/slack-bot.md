# Slack Bot

`@slack/bolt`를 **Socket Mode**로 구동한다. 슬래시 커맨드와 멘션/DM을 모두 지원한다.

## Socket Mode란

봇이 Slack과 **WebSocket**으로 연결을 맺어 이벤트를 수신하는 방식. 공개 HTTP 엔드포인트(ngrok, 배포 URL)가 필요 없어 로컬에서 바로 실행할 수 있다. 소규모 내부 봇에 적합하다.

## Slack 앱 설정 단계

[api.slack.com/apps](https://api.slack.com/apps) 에서 앱을 생성한 뒤:

1. **Socket Mode** 활성화 (Settings → Socket Mode → On)
2. **App-Level Token** 생성 — `connections:write` 스코프 → `xapp-...` (→ `SLACK_APP_TOKEN`)
3. **Bot Token Scopes** 추가 (OAuth & Permissions):
   - `commands` — 슬래시 커맨드
   - `app_mentions:read` — 멘션 수신
   - `chat:write` — 메시지 전송
   - `im:history` — DM 내용 읽기
4. 워크스페이스에 설치 → **Bot User OAuth Token** `xoxb-...` (→ `SLACK_BOT_TOKEN`)
5. **Event Subscriptions** → Subscribe to bot events:
   - `app_mention`
   - `message.im`
6. **Slash Commands** → `/lunch` 등록 (Socket Mode에서는 Request URL 불필요)

> 토큰은 `.env`로 관리한다(`docs/setup.md`).

## Bolt 앱 구성 (`src/slack/app.ts`)

```ts
import { App } from "@slack/bolt";

const app = new App({
  token: config.slackBotToken, // xoxb-
  appToken: config.slackAppToken, // xapp-
  socketMode: true,
});
```

## 인터랙션

### 1. `/lunch` — 랜덤 추천 (`src/slack/commands.ts`)

`/lunch` 입력 시 `restaurantService.getRandom(3)`로 3개를 뽑아 Block Kit으로 응답한다.

```ts
app.command("/lunch", async ({ ack, respond }) => {
  await ack();
  const picks = restaurantService.getRandom(3);
  await respond(formatRecommendations("오늘의 랜덤 점심 추천 🍽️", picks));
});
```

### 2. 멘션 / DM — 텍스트 유무로 분기 (`src/slack/events.ts`)

- 텍스트가 **없으면** → 랜덤 추천 (`/lunch`와 동일)
- 텍스트가 **있으면** → 무드 분석 추천 (Gemini, `docs/gemini-mood.md`)

```ts
import type { SayFn } from "@slack/bolt";

async function handleUserText(text: string | undefined, say: SayFn): Promise<void> {
  const mood = (text || "").trim();
  if (!mood) {
    await say(formatRecommendations("오늘의 랜덤 점심 추천 🍽️", restaurantService.getRandom(3)));
    return;
  }
  const picks = await geminiService.recommendByMood(mood, restaurantService.listCandidates());
  await say(formatRecommendations(`"${mood}" 무드에 맞는 추천 🍽️`, picks));
}

// 멘션: 봇 멘션 토큰(<@...>)을 제거한 나머지를 무드로 사용
app.event("app_mention", async ({ event, say }) => {
  const text = (event.text || "").replace(/<@[^>]+>/g, "");
  await handleUserText(text, say);
});

// DM: 봇 자신의 메시지나 시스템 변경 이벤트는 무시
app.message(async ({ message, say }) => {
  if (message.subtype || "bot_id" in message) return;
  const text = "text" in message ? message.text : undefined;
  await handleUserText(text, say);
});
```

## 메시지 포맷 (`src/slack/format.ts`)

식당 목록을 Block Kit으로 변환한다. 무드 추천일 경우 Gemini가 준 `reason`을 함께 표시한다.

```json
{
  "blocks": [
    { "type": "header", "text": { "type": "plain_text", "text": "오늘의 랜덤 점심 추천 🍽️" } },
    {
      "type": "section",
      "text": {
        "type": "mrkdwn",
        "text": "*할매국밥* · 한식 · ₩ · 도보 5분\n진한 돼지국밥 한 그릇으로 속을 든든하게"
      }
    },
    { "type": "divider" }
  ]
}
```

무드 추천 시 각 section 끝에 `> 추천 이유: ...`를 덧붙인다.

## 구현 메모

- 핸들러는 얇게: 입력 파싱 → 서비스 호출 → 포맷팅만. 로직은 서비스 레이어에(`docs/architecture.md`).
- Gemini 호출은 수 초가 걸릴 수 있으므로, 무드 추천 시 "분석 중…" 임시 메시지 후 결과로 교체하는 UX를 고려한다(선택).

## 관련 문서

- 아키텍처: `docs/architecture.md`
- Gemini 무드 추천: `docs/gemini-mood.md`
- 설치/실행/토큰: `docs/setup.md`
