import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import Database from "better-sqlite3";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// config.ts를 거치지 않고 DB_PATH만 직접 읽는다.
// → Slack/Gemini 토큰 없이도 `pnpm seed`가 동작하도록.
const dbPath = process.env.DB_PATH || "./data/lunch.db";

// 데이터 디렉토리 보장
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

// 스키마 초기화 (idempotent)
const schema = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
db.exec(schema);

export default db;
