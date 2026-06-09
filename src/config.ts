import "dotenv/config";

// 필수 환경변수 검증 — 없으면 시작 시 즉시 실패
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`환경변수 ${name}가 설정되지 않았습니다. .env를 확인하세요.`);
  }
  return value;
}

export interface Config {
  slackBotToken: string;
  slackAppToken: string;
  geminiApiKey: string;
  geminiModel: string;
  apiPort: number;
  dbPath: string;
}

const config: Config = {
  slackBotToken: required("SLACK_BOT_TOKEN"),
  slackAppToken: required("SLACK_APP_TOKEN"),
  geminiApiKey: required("GEMINI_API_KEY"),
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
  apiPort: parseInt(process.env.API_PORT || "3000", 10),
  dbPath: process.env.DB_PATH || "./data/lunch.db",
};

export default config;
