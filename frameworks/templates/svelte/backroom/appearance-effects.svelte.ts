/* The admin's appearance follows the document, including menus and dialogs. */

import { createMotionStyle, usePreference, type MotionStyleValue } from "$lib/components/keyframery/motion-style"

import type { Appearance } from "./store.svelte"

export const backroomMotion = createMotionStyle({ storageKey: null })

const STYLE_SPEED: Record<MotionStyleValue, number> = { subtle: 0.7, calm: 1.35, springy: 1, snappy: 0.6, playful: 1.15 }

/** Apply the shop's preferences while it is mounted, then restore the host page. */
export function useApplyAppearance(readAppearance: () => Appearance) {
  const motion = usePreference(backroomMotion)
  $effect(() => {
    const html = document.documentElement
    const before = {
      dark: html.classList.contains("dark"),
      scheme: html.style.colorScheme,
      dir: html.getAttribute("dir"),
      speed: html.style.getPropertyValue("--kf-speed"),
    }
    return () => {
      html.classList.toggle("dark", before.dark)
      html.style.colorScheme = before.scheme
      if (before.dir === null) html.removeAttribute("dir")
      else html.setAttribute("dir", before.dir)
      if (before.speed) html.style.setProperty("--kf-speed", before.speed)
      else html.style.removeProperty("--kf-speed")
    }
  })

  $effect(() => {
    const html = document.documentElement
    const theme = readAppearance().theme
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && query.matches)
      html.classList.toggle("dark", dark)
      html.style.colorScheme = dark ? "dark" : "light"
    }
    apply()
    if (theme !== "system") return
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  })

  $effect(() => {
    document.documentElement.setAttribute("dir", readAppearance().dir)
  })

  $effect(() => {
    document.documentElement.style.setProperty("--kf-speed", String(+(STYLE_SPEED[motion.current.value] * readAppearance().speed).toFixed(3)))
  })
}
