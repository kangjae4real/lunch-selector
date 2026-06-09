import * as restaurantService from "../services/restaurantService";

import { formatRecommendations } from "./format";

import type { App } from "@slack/bolt";

export function registerCommands(app: App): void {
  // /lunch → 랜덤 3개 추천
  app.command("/lunch", async ({ ack, respond }) => {
    await ack();
    const picks = restaurantService.getRandom(3);
    await respond(formatRecommendations("오늘의 랜덤 점심 추천 🍽️", picks));
  });
}
