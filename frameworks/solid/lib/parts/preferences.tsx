import { omit, type ComponentProps } from "solid-js"
/* Drop-in for `@ui-sdk/solid/preferences`, plus Keyframery's own preference: the motion style.

   `Preferences` and `usePreference` pass through untouched. A preference only puts a value on a
   `data-*` attribute; what moves is whatever your CSS styles by it.

   The motion style is the preference every Keyframery component already follows. Each duration is
   written as calc(Nms * var(--kf-speed, 1)) and each easing reads --ease-house, --ease-spring or
   --ease-pop, so one `data-motion` attribute changes how the whole set moves: subtle (the default:
   quiet, no bounce, --kf-flourish 0 so only feedback moves), calm (slower, no bounce), springy,
   snappy (fast, crisp) and playful (more spring).

   `motionStyle` is global (on <html>, so popups at the end of <body> follow it too) and saved in
   localStorage. Mount `MotionStyle` once to apply it. `createMotionStyle({ global: false })` makes a
   scoped one: its attribute goes on the MotionStyle element (display: contents) and only the
   content inside follows it. */

import { createLocalStorage, createPreference } from "@ui-sdk/core"
import { Preferences } from "@ui-sdk/solid/preferences"

export * from "@ui-sdk/solid/preferences"

const motionStyles = ["subtle", "calm", "springy", "snappy", "playful"] as const

type MotionStyleValue = (typeof motionStyles)[number]

function createMotionStyle(input: {
  /** Put the attribute on <html> (default) or only on the MotionStyle element. */
  global?: boolean
  /** The localStorage key; null keeps the choice for this visit only. */
  storageKey?: string | null
} = {}) {
  const { storageKey = "kf-motion-style" } = input
  return createPreference({
    values: motionStyles,
    defaultValue: "subtle",
    attribute: "data-motion",
    global: (input.global ?? true),
    storage: storageKey ? createLocalStorage(storageKey) : undefined,
  })
}

type MotionStylePreference = ReturnType<typeof createMotionStyle>

const motionStyle = createMotionStyle()

/* The springy reset (a springy area inside a calm page) lives in the motion tokens, with the other styles. */
function MotionStyle(input: Omit<ComponentProps<typeof Preferences>, "preferences"> & { preference?: MotionStylePreference }) {
  const props = omit(input, "preference")
  return (
    <Preferences preferences={[(input.preference ?? motionStyle)]} {...props} />
  )
}

export { createMotionStyle, MotionStyle, motionStyle, type MotionStylePreference, motionStyles, type MotionStyleValue }
