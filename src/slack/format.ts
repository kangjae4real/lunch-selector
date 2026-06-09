import type { RecommendedRestaurant } from "../types";
import type { KnownBlock } from "@slack/types";

export interface SlackMessage {
  blocks: KnownBlock[];
  text: string;
}

// 식당 목록을 Slack Block Kit 메시지로 변환한다.
// restaurant.reason 이 있으면(무드 추천) 추천 이유를 함께 표시한다.
export function formatRecommendations(title: string, restaurants: RecommendedRestaurant[]): SlackMessage {
  const blocks: KnownBlock[] = [{ type: "header", text: { type: "plain_text", text: title, emoji: true } }];

  if (!restaurants.length) {
    blocks.push({
      type: "section",
      text: { type: "mrkdwn", text: "등록된 식당이 없어요. 먼저 식당을 등록해주세요." },
    });
    return { blocks, text: title };
  }

  for (const r of restaurants) {
    const meta = [r.category, r.price_range, r.distance_min != null ? `도보 ${r.distance_min}분` : null]
      .filter(Boolean)
      .join(" · ");

    let text = `*${r.name}*${meta ? ` · ${meta}` : ""}`;
    if (r.description) text += `\n${r.description}`;
    if (r.reason) text += `\n> 추천 이유: ${r.reason}`;

    blocks.push({ type: "section", text: { type: "mrkdwn", text } });
    blocks.push({ type: "divider" });
  }
  blocks.pop(); // 마지막 divider 제거

  return { blocks, text: title }; // text: 알림/폴백용
}
