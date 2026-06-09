import express from "express";

import restaurantsRouter from "./routes/restaurants";

import type { Express, NextFunction, Request, Response } from "express";

export function createApiServer(): Express {
  const app = express();
  app.use(express.json());

  // 헬스체크
  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/restaurants", restaurantsRouter);

  // 통합 에러 핸들러 (4-arity여야 Express가 에러 핸들러로 인식)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[api] error:", err.message);
    res.status(500).json({ error: "서버 내부 오류" });
  });

  return app;
}
