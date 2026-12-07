import type { Language } from "./data"
import { count as formatCount } from "./format"
import type { Message } from "./i18n"

export { default as ChatMessages } from "./chat/ChatMessages.vue"
export { default as ChatThread } from "./chat/ChatThread.vue"
export { default as MessageComposer } from "./chat/MessageComposer.vue"

export const reactions = [
  { emoji: "👍", label: "Thumbs up" },
  { emoji: "🎉", label: "Celebrate" },
  { emoji: "✅", label: "Agreed" },
  { emoji: "❤️", label: "Heart" },
] as const

export function replyCount(t: (key: Message) => string, language: Language, count: number) {
  return count === 1 ? t("1 reply") : t("{count} replies").replace("{count}", formatCount(count, language))
}
