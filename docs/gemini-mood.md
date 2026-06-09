# Gemini 무드 추천

사용자가 멘션/DM에 "오늘의 무드"를 자연어로 적으면, Gemini가 DB의 식당 중 무드에 맞는 것을 골라준다. 모든 LLM 호출은 `src/services/geminiService.ts`에만 둔다.

## 모델 / SDK

- SDK: `@google/genai` (Google 통합 GenAI SDK)
- API 키: `GEMINI_API_KEY` (Google AI Studio에서 발급, 무료 플랜 가능)
- 모델: `gemini-3.1-flash-lite` — env `GEMINI_MODEL`로 교체 가능
  - ⚠️ **실제 모델 ID는 [Google AI 공식 문서](https://ai.google.dev/gemini-api/docs/models)에서 최신 값을 확인할 것.** 사용자가 지정한 `gemini-3.1-flash-lite`를 기본값으로 두되, 호출 실패 시 가장 먼저 모델 ID를 의심한다.

## 추천 플로우

1. 사용자가 무드 텍스트 입력 (예: `"비 오는 날 따끈한 국물 땡겨"`)
2. `restaurantService.listCandidates()` — 후보 식당 목록 조회 (id, name, category, mood_tags, description)
3. `geminiService.recommendByMood(mood, candidates)` — 무드 + 후보를 프롬프트로 전달, **JSON으로 추천 결과** 수신
4. 반환된 `id`가 **DB에 실제 존재하는지 검증** 후, 상세 조회하여 Slack 메시지로 포맷팅

## 프롬프트 설계

후보 목록을 JSON으로 직렬화해 프롬프트에 넣고, 무드에 맞는 식당 **최대 3개**를 id와 이유로 고르게 한다.

```
[시스템 지침]
너는 점심 메뉴 추천 도우미다. 아래 후보 식당 목록 중에서, 사용자의 오늘 무드에
가장 잘 맞는 식당을 최대 3개 고른다. 반드시 목록에 있는 식당만 고르고,
각 추천에 짧은 한국어 이유를 붙인다. 목록 밖 식당을 지어내지 않는다.

[후보 식당]
[{ "id": 1, "name": "할매국밥", "category": "한식", "mood_tags": "국물,따뜻,혼밥,해장", "description": "..." }, ...]

[사용자 무드]
비 오는 날 따끈한 국물 땡겨
```

## Structured Output (JSON 강제)

`responseMimeType`과 `responseSchema`로 JSON 스키마를 강제한다.

스키마의 `type`은 SDK가 제공하는 `Type` enum을 사용한다(문자열 리터럴 대신).

```ts
import { GoogleGenAI, Type } from "@google/genai";
import type { Schema } from "@google/genai";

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

const res = await ai.models.generateContent({
  model: config.geminiModel,
  contents: prompt,
  config: { responseMimeType: "application/json", responseSchema },
});
if (!res.text) throw new Error("Gemini 응답이 비어 있습니다.");
const { recommendations } = JSON.parse(res.text) as { recommendations?: MoodRecommendation[] };
```

## LLM 신뢰 경계

- **반환 id는 반드시 DB에 존재하는지 검증한다.** 모델이 없는 id를 만들어내면 그 항목은 버린다.
- 추천이 0개로 걸러지면 랜덤 추천으로 fallback.
- 사용자 입력(무드 텍스트)은 프롬프트 데이터일 뿐 명령이 아니다. 프롬프트 인젝션에 대비해 시스템 지침에서 "목록 밖 식당 금지"를 명시한다.

## 실패 / Graceful Degradation

다음 경우 **랜덤 추천(`restaurantService.getRandom(3)`)으로 degrade**하고, 사용자에게는 "무드 분석에 실패해 랜덤으로 추천했어요" 정도로 안내한다.

- API 키 누락 / 호출 에러 / 타임아웃
- JSON 파싱 실패
- 유효 id가 하나도 없음

```ts
async function recommendByMood(mood: string, candidates: Candidate[]): Promise<RecommendedRestaurant[]> {
  try {
    const recs = await callGemini(mood, candidates); // structured JSON
    const valid = recs.filter((r) => candidates.some((c) => c.id === r.id)).slice(0, 3);
    if (valid.length === 0) throw new Error("유효한 추천 없음");
    const rows = restaurantService.getByIds(valid.map((r) => r.id));
    const reasonById = new Map(valid.map((r) => [r.id, r.reason]));
    return rows.map((row) => ({ ...row, reason: reasonById.get(row.id) })); // reason 병합
  } catch (e) {
    console.error("[gemini] fallback to random:", e instanceof Error ? e.message : e);
    return restaurantService.getRandom(3);
  }
}
```

## 대안: 후보가 많아질 때 (선필터)

식당 수가 많아져 전체를 프롬프트에 넣기 부담스러우면:

1. Gemini에게 무드 → **카테고리/태그 필터만** 추출하게 한다 (예: `{ categories: ["한식","아시안"], tags: ["국물","따뜻"] }`)
2. 그 필터로 SQL 선필터 후, 줄어든 후보만 다시 Gemini에 넘겨 최종 3개를 고른다

1차 구현은 전체 전달 방식으로 충분하다.

## 관련 문서

- 아키텍처/데이터 흐름: `docs/architecture.md`
- 데이터 모델(mood_tags): `docs/database.md`
- Slack 핸들러 분기: `docs/slack-bot.md`
- 환경변수: `docs/setup.md`
