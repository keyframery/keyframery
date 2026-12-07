/* Shared page headers, fields, links and downloads. */

export { default as Choice } from "./kit/Choice.vue"
export { default as FrontdeskDatePicker } from "./kit/FrontdeskDatePicker.vue"
export { default as InlineLink } from "./kit/InlineLink.vue"
export { default as LabelledField } from "./kit/LabelledField.vue"
export { default as PageHeader } from "./kit/PageHeader.vue"
export { default as PeopleStack } from "./kit/PeopleStack.vue"
export { default as PersonAvatar } from "./kit/PersonAvatar.vue"
export { default as WorkspaceMark } from "./kit/WorkspaceMark.vue"

export const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

/** The page's vertical rhythm, which follows the density setting. */
export const pageStack = "flex flex-col gap-[var(--fd-section)] [--segmented-control-height:1.5rem] [--tabs-height:1.75rem]"

export type Option = { value: string; label: string; disabled?: boolean; confirm?: string }

/** How a text link looks: the words only, no surface at rest or on hover, an underline under the pointer.
    (A control gets a surface; a link doesn't.) The button's sheen is a background image, so it goes too:
    left on, it draws a faint grey chip behind every contact name and ticket number. */
export const linkLook =
  "h-auto rounded-[4px] bg-none! px-0 py-0.5 font-semibold shadow-none! dark:bg-none! dark:shadow-none! not-data-disabled:hover:bg-transparent! not-data-disabled:active:bg-transparent! hover:underline underline-offset-4 decoration-foreground/30 focus-visible:ring-offset-1"

/** Downloads text as a file in the browser. */
export function downloadText(name: string, text: string, type = "text/csv") {
  /* A byte order mark so spreadsheet apps read localized Frontdesk data as UTF-8. */
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: `${type};charset=utf-8` }))
  const a = document.createElement("a")
  a.href = url
  a.download = name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const csvCell = (value: string | number) => {
  const text = String(value)
  /* Text that a spreadsheet could read as a formula gets a leading apostrophe. Numbers can't be formulas,
     so a negative amount (as a number or as plain digits) stays a number. */
  const plainNumber = /^-?\d+(\.\d+)?$/.test(text)
  const safe = typeof value === "string" && !plainNumber && /^[\t\r]|^\s*[=+@-]/.test(text) ? `'${text}` : text
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe
}
