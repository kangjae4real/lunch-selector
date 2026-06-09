import { Router } from "express";

import * as restaurantService from "../../services/restaurantService";

const router = Router();

// GET /restaurants — 전체 목록
router.get("/", (_req, res) => {
  res.json(restaurantService.listAll());
});

// GET /restaurants/random?count=3 — 랜덤 N개
router.get("/random", (req, res) => {
  const count = parseInt(String(req.query.count ?? "3"), 10);
  if (Number.isNaN(count) || count < 1 || count > 10) {
    res.status(400).json({ error: "count는 1~10 사이여야 합니다." });
    return;
  }
  res.json(restaurantService.getRandom(count));
});

// POST /restaurants — 등록
router.post("/", (req, res) => {
  const body = req.body ?? {};
  if (!body.name) {
    res.status(400).json({ error: "name은 필수입니다." });
    return;
  }
  const created = restaurantService.create(body);
  res.status(201).json(created);
});

// PUT /restaurants/:id — 부분 수정
router.put("/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "id가 올바르지 않습니다." });
    return;
  }
  const updated = restaurantService.update(id, req.body ?? {});
  if (!updated) {
    res.status(404).json({ error: "식당을 찾을 수 없습니다." });
    return;
  }
  res.json(updated);
});

// DELETE /restaurants/:id
router.delete("/:id", (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (Number.isNaN(id)) {
    res.status(400).json({ error: "id가 올바르지 않습니다." });
    return;
  }
  const ok = restaurantService.remove(id);
  if (!ok) {
    res.status(404).json({ error: "식당을 찾을 수 없습니다." });
    return;
  }
  res.json({ deleted: true, id });
});

export default router;
