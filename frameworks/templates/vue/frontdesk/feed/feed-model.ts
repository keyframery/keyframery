import type { FeedEntry } from "../data"
import type { Message } from "../i18n"
import { can, effectiveRole, me, type State } from "../store"

export const feedPath = "/team/feed"
export const feedEntryPath = (id: string) => `${feedPath}/${encodeURIComponent(id)}`
export type Kind = FeedEntry["kind"]
export const kindName: Record<Kind, Message> = {
  update: "Update", project: "Project", deal: "Deal", release: "Release", member: "Team news",
}

export function canManage(state: State, entry: FeedEntry) {
  const actor = me(state)
  if (!actor || !can(state, "feed:write")) return false
  if (entry.authorId === actor.id) return true
  const role = effectiveRole(state)?.id
  return (actor.role === "owner" || actor.role === "admin") && (role === "owner" || role === "admin")
}

export function relatedLabel(to: string): Message {
  if (to.startsWith("/projects")) return "Open project"
  if (to.startsWith("/crm/deals")) return "Open deal"
  if (to.startsWith("/team/blog")) return "Read the post"
  if (to.startsWith("/team/users") || to.startsWith("/profiles/user")) return "View profile"
  return "Open"
}
