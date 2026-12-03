/* Theme, sidebar style, density, direction, motion style and speed. */
import { onMounted, onScopeDispose, watchEffect } from "vue"

import { createMotionStyle, type MotionStyleValue, usePreference } from "@/components/keyframery/motion-style"

import type { Appearance } from "./store"

export { default as AppearanceDrawer } from "./appearance/AppearanceDrawer.vue"
export { default as AppearanceSections } from "./appearance/AppearanceSections.vue"

/** The admin's motion style. On <html>, so popups follow it. */
export const backroomMotion = createMotionStyle({ storageKey: null })

/* The style's own speed is multiplied by the value chosen in Appearance. */
const STYLE_SPEED: Record<MotionStyleValue, number> = { subtle: 0.7, calm: 1.35, springy: 1, snappy: 0.6, playful: 1.15 }

/** Applies the admin's appearance to <html> and restores the host app's values when it unmounts. */
export function useApplyAppearance(appearance: () => Appearance) {
  const motion = usePreference(backroomMotion)
  let restore: (() => void) | undefined
  onMounted(() => {
    const html = document.documentElement
    const before = {
      dark: html.classList.contains("dark"),
      scheme: html.style.colorScheme,
      dir: html.getAttribute("dir"),
      speed: html.style.getPropertyValue("--kf-speed"),
      speedPriority: html.style.getPropertyPriority("--kf-speed"),
    }
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const stop = watchEffect((onCleanup) => {
      const { theme, dir, speed } = appearance()
      const applyTheme = () => {
        const dark = theme === "dark" || (theme === "system" && query.matches)
        html.classList.toggle("dark", dark)
        html.style.colorScheme = dark ? "dark" : "light"
      }
      applyTheme()
      html.setAttribute("dir", dir)
      html.style.setProperty("--kf-speed", String(+(STYLE_SPEED[motion.value.value] * speed).toFixed(3)))
      if (theme === "system") {
        query.addEventListener("change", applyTheme)
        onCleanup(() => query.removeEventListener("change", applyTheme))
      }
    })
    restore = () => {
      stop()
      html.classList.toggle("dark", before.dark)
      html.style.colorScheme = before.scheme
      if (before.dir === null) html.removeAttribute("dir")
      else html.setAttribute("dir", before.dir)
      if (before.speed) html.style.setProperty("--kf-speed", before.speed, before.speedPriority)
      else html.style.removeProperty("--kf-speed")
    }
  })
  onScopeDispose(() => restore?.())
}
