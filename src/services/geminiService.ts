import { GoogleGenAI, Type } from "@google/genai";

import config from "../config";

import * as restaurantService from "./restaurantService";

import type { Candidate } from "./restaurantService";
import type { MoodRecommendation, RecommendedRestaurant, Restaurant } from "../types";
import type { Schema } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

// 모델이 반환해야 하는 JSON 구조 강제
const responseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    recommendations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          reason: { type: Type.STRING },
        },
        required: ["id", "reason"],
      },
    },
  },
  required: ["recommendations"],
};

function buildPrompt(mood: string, candidates: Candidate[]): string {
  return [
    "너는 점심 메뉴 추천 도우미다. 아래 후보 식당 목록 중에서, 사용자의 오늘 무드에",
    "가장 잘 맞는 식당을 최대 3개 고른다. 반드시 목록에 있는 식당만 고르고,",
    "각 추천에 짧은 한국어 이유를 붙인다. 목록 밖 식당을 지어내지 않는다.",
    "",
    "[후보 식당]",
    JSON.stringify(candidates),
    "",
    "[사용자 무드]",
    mood,
  ].join("\n");
}

async function callGemini(mood: string, candidates: Candidate[]): Promise<MoodRecommendation[]> {
  const res = await ai.models.generateContent({
    model: config.geminiModel,
    contents: buildPrompt(mood, candidates),
    config: {
      responseMimeType: "application/json",
      responseSchema,
    },
  });
  if (!res.text) throw new Error("Gemini 응답이 비어 있습니다.");
  const parsed = JSON.parse(res.text) as { recommendations?: MoodRecommendation[] };
  return parsed.recommendations ?? [];
}

// 무드 텍스트로 추천. 실패 시 랜덤 추천으로 graceful degrade.
export async function recommendByMood(mood: string, candidates: Candidate[]): Promise<RecommendedRestaurant[]> {
  try {
    if (!candidates.length) return restaurantService.getRandom(3);

    const recs = await callGemini(mood, candidates);

    // LLM 신뢰 경계: 반환된 id가 실제 후보에 있는지 검증
    const valid = recs.filter((r) => candidates.some((c) => c.id === r.id)).slice(0, 3);
    if (valid.length === 0) throw new Error("유효한 추천 없음");

    const rows = restaurantService.getByIds(valid.map((r) => r.id));
    const reasonById = new Map(valid.map((r) => [r.id, r.reason]));
    return rows.map((row: Restaurant) => ({ ...row, reason: reasonById.get(row.id) }));
  } catch (e) {
    console.error("[gemini] fallback to random:", e instanceof Error ? e.message : e);
    return restaurantService.getRandom(3);
  }
}
