import { today, typedDay } from "./crm-values"
import type { Language } from "./i18n"

/** Why a close date can't be saved, or `undefined`. `input` is the date field: the picker refuses typed text before
    `min`, so a typed past date reads as invalid there and gets the past-date message here. */
export function closeDateError(day: string | null, input?: HTMLInputElement | null, language?: Language) {
  if (input && !input.checkValidity()) {
    const typed = typedDay(input.value, language)
    return typed && typed < today() ? "Choose today or a later date." as const : "Enter a valid expected close date." as const
  }
  if (!day) return "Choose an expected close date." as const
  if (day < today()) return "Choose today or a later date." as const
  return undefined
}
