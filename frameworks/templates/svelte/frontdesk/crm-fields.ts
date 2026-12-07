import { today, typedDay } from "./crm-values"
import type { Language } from "./data"

/** The picker keeps its last committed date while invalid text is being corrected. */
export function closeDateError(day: string | null, input?: HTMLInputElement | null, language?: Language) {
  if (input && !input.checkValidity()) {
    const typed = typedDay(input.value, language)
    return typed && typed < today() ? "Choose today or a later date." as const : "Enter a valid expected close date." as const
  }
  if (!day) return "Choose an expected close date." as const
  if (day < today()) return "Choose today or a later date." as const
  return undefined
}
