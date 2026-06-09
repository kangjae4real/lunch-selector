import "./db/index"; // DB 초기화 (import 시 스키마 생성)

import { createApiServer } from "./api/server";
import config from "./config";
import { createSlackApp } from "./slack/app";

async function main(): Promise<void> {
  // Slack 봇 (Socket Mode)
  const slackApp = createSlackApp();
  await slackApp.start();
  console.log("⚡️ Slack 봇이 Socket Mode로 실행 중입니다.");

  // REST API
  const api = createApiServer();
  api.listen(config.apiPort, () => {
    console.log(`🌐 REST API가 http://localhost:${config.apiPort} 에서 실행 중입니다.`);
  });
}

main().catch((e: unknown) => {
  console.error("시작 실패:", e instanceof Error ? e.message : e);
  process.exit(1);
});
