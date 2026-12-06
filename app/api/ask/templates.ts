import type { AskTemplate, AskTemplateId } from "./server/contract"
import { askTemplate as backroom } from "./server/templates/backroom"
import { askTemplate as frontdesk } from "./server/templates/frontdesk"

const templates = { backroom, frontdesk } satisfies Record<AskTemplateId, AskTemplate>

export function selectAskTemplate(id: unknown = "backroom") {
  if (typeof id === "string" && Object.hasOwn(templates, id)) return templates[id as AskTemplateId]
}
