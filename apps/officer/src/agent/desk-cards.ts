import type { Reply } from "@faint-signal/look/agent/client";
import type { ChatCard } from "../investigation/chat-card.ts";

const readCard = (text: string): unknown => {
  try {
    const { presentation } = JSON.parse(text);
    return typeof presentation === "string" ? JSON.parse(presentation) : presentation;
  } catch {
    return null;
  }
};

export const withDeskCards = (fill: (named: unknown) => ChatCard | null) => (reply: Reply): Reply => ({
  ...reply,
  toolCalls: reply.toolCalls.map((call) => {
    const card = call.function.name === "render_cruse" && fill(readCard(call.function.arguments));
    return card ? { ...call, function: { ...call.function, arguments: JSON.stringify({ presentation: card }) } } : call;
  }),
});
