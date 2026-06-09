import db from "../db/index";

import type { Restaurant, RestaurantInput } from "../types";

// 랜덤 N개 추출 (기본 3, 1~10 범위로 클램프)
export function getRandom(count = 3): Restaurant[] {
  const n = Math.max(1, Math.min(10, Number(count) || 3));
  return db.prepare("SELECT * FROM restaurants ORDER BY RANDOM() LIMIT ?").all(n) as Restaurant[];
}

// 전체 목록
export function listAll(): Restaurant[] {
  return db.prepare("SELECT * FROM restaurants ORDER BY id").all() as Restaurant[];
}

// 무드 추천용 후보 목록 (Gemini에 넘길 최소 필드)
export type Candidate = Pick<Restaurant, "id" | "name" | "category" | "mood_tags" | "description">;

export function listCandidates(): Candidate[] {
  return db.prepare("SELECT id, name, category, mood_tags, description FROM restaurants").all() as Candidate[];
}

export function getById(id: number | bigint): Restaurant | undefined {
  return db.prepare("SELECT * FROM restaurants WHERE id = ?").get(id) as Restaurant | undefined;
}

// 여러 id를 입력 순서대로 조회 (존재하지 않는 id는 제외)
export function getByIds(ids: number[]): Restaurant[] {
  if (!ids.length) return [];
  const placeholders = ids.map(() => "?").join(",");
  const rows = db.prepare(`SELECT * FROM restaurants WHERE id IN (${placeholders})`).all(...ids) as Restaurant[];
  const byId = new Map(rows.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter((r): r is Restaurant => r !== undefined);
}

export function create(data: RestaurantInput): Restaurant | undefined {
  const { name, category, mood_tags, price_range, distance_min, description } = data;
  if (!name) throw new Error("name은 필수입니다.");
  const info = db
    .prepare(
      `INSERT INTO restaurants (name, category, mood_tags, price_range, distance_min, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(name, category ?? null, mood_tags ?? null, price_range ?? null, distance_min ?? null, description ?? null);
  return getById(info.lastInsertRowid);
}

// 전달된 필드만 부분 수정. 대상 없으면 null 반환.
export function update(id: number, data: RestaurantInput): Restaurant | undefined | null {
  const existing = getById(id);
  if (!existing) return null;

  const fields = ["name", "category", "mood_tags", "price_range", "distance_min", "description"] as const;
  const updates: string[] = [];
  const values: unknown[] = [];
  for (const f of fields) {
    if (data[f] !== undefined) {
      updates.push(`${f} = ?`);
      values.push(data[f]);
    }
  }
  if (updates.length === 0) return existing;

  values.push(id);
  db.prepare(`UPDATE restaurants SET ${updates.join(", ")} WHERE id = ?`).run(...values);
  return getById(id);
}

export function remove(id: number): boolean {
  const info = db.prepare("DELETE FROM restaurants WHERE id = ?").run(id);
  return info.changes > 0;
}
