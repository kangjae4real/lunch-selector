import * as geminiService from "../services/geminiService";
import * as restaurantService from "../services/restaurantService";

import { formatRecommendations } from "./format";

import type { App, SayFn } from "@slack/bolt";

// 텍스트 유무로 분기: 없으면 랜덤, 있으면 Gemini 무드 추천
async function handleUserText(text: string | undefined, say: SayFn): Promise<void> {
  const mood = (text || "").trim();

  if (!mood) {
    await say(formatRecommendations("오늘의 랜덤 점심 추천 🍽️", restaurantService.getRandom(3)));
    return;
  }

  const picks = await geminiService.recommendByMood(mood, restaurantService.listCandidates());
  await say(formatRecommendations(`"${mood}" 무드에 맞는 추천 🍽️`, picks));
}

export function registerEvents(app: App): void {
  // 채널 멘션: 봇 멘션 토큰(<@...>)을 제거한 나머지를 무드로 사용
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
}
