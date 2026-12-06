/* How the admin looks and moves: theme, layout, sidebar style and skin, cards, content width, accent,
   language, density, reading direction, motion style and motion speed. The store holds all of it
   except the motion style, which is a UI SDK preference (`frontdeskMotion`) so every Keyframery
   component, popups included, follows it. It remembers choices on this device.

   `useApplyAppearance` puts the choices on the page; `AppearanceDrawer` is the settings sheet. */

import { createPreference } from "@ui-sdk/core"
import { usePreference } from "@ui-sdk/vue/preferences"
import { onMounted, onScopeDispose, ref, watch } from "vue"

import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store"

export { default as AppearanceDrawer } from "./appearance/AppearanceDrawer.vue"
export { default as AppearanceSections } from "./appearance/AppearanceSections.vue"

export const motionLabels = {
  subtle: "Subtle", calm: "Calm", springy: "Springy", snappy: "Snappy", playful: "Playful",
} as const

export type MotionStyleValue = keyof typeof motionLabels

// Apply the attribute in useApplyAppearance so a Nuxt layout can hydrate first.
export const frontdeskMotion = createPreference({
  values: Object.keys(motionLabels) as MotionStyleValue[],
  defaultValue: "subtle",
  attribute: "data-motion",
  global: false,
})

/* Each style's own speed, from the motion tokens. The speed setting multiplies it. */
const STYLE_SPEED: Record<MotionStyleValue, number> = { subtle: 0.7, calm: 1.35, springy: 1, snappy: 0.6, playful: 1.15 }

export const layouts = [["vertical", "Vertical"], ["compact", "Compact"], ["horizontal", "Horizontal"], ["two-column", "Two-column"]] as const
export const skins = [["default", "Default"], ["semi-dark", "Semi-dark"]] as const
export const cards = [["bordered", "Bordered"], ["shadowed", "Shadowed"]] as const
export const widths = [["full", "Full"], ["boxed", "Boxed"]] as const
export const accents = [["teal", "Teal"], ["blue", "Blue"], ["green", "Green"], ["amber", "Amber"], ["rose", "Rose"], ["slate", "Slate"]] as const
export const languages = [["en", "English"], ["es", "Español"], ["ar", "العربية"]] as const

/** Puts the appearance on <html>: the `dark` class, `dir`, `lang`, the accent and `--kf-speed`. Restores what was there when the admin unmounts. */
export function useApplyAppearance(appearance: () => Appearance) {
  const motion = usePreference(frontdeskMotion)
  let restore: (() => void) | undefined
  onMounted(() => {
    const html = document.documentElement
    const before = {
      dark: html.classList.contains("dark"), scheme: html.style.colorScheme, dir: html.getAttribute("dir"),
      motion: html.getAttribute("data-motion"), speed: html.style.getPropertyValue("--kf-speed"),
      lang: html.lang, accent: html.getAttribute("data-fd-accent"),
    }
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const stopTheme = watch(() => appearance().theme, (theme, _, onCleanup) => {
      const apply = () => {
        const dark = theme === "dark" || (theme === "system" && query.matches)
        html.classList.toggle("dark", dark)
        html.style.colorScheme = dark ? "dark" : "light"
      }
      apply()
      if (theme !== "system") return
      query.addEventListener("change", apply)
      onCleanup(() => query.removeEventListener("change", apply))
    }, { immediate: true })
    const stopPage = watch(() => [appearance().dir, appearance().accent, appearance().language] as const, ([dir, accent, language]) => {
      html.setAttribute("dir", dir)
      html.setAttribute("data-fd-accent", accent)
      html.lang = language
    }, { immediate: true })
    const stopMotion = watch(() => [motion.value.value, appearance().speed] as const, ([style, speed]) => {
      html.setAttribute("data-motion", style)
      html.style.setProperty("--kf-speed", String(+(STYLE_SPEED[style] * speed).toFixed(3)))
    }, { immediate: true })
    restore = () => {
      stopTheme()
      stopPage()
      stopMotion()
      html.classList.toggle("dark", before.dark)
      html.style.colorScheme = before.scheme
      if (before.dir === null) html.removeAttribute("dir")
      else html.setAttribute("dir", before.dir)
      if (before.motion === null) html.removeAttribute("data-motion")
      else html.setAttribute("data-motion", before.motion)
      html.lang = before.lang
      if (before.accent === null) html.removeAttribute("data-fd-accent")
      else html.setAttribute("data-fd-accent", before.accent)
      if (before.speed) html.style.setProperty("--kf-speed", before.speed)
      else html.style.removeProperty("--kf-speed")
    }
  })
  onScopeDispose(() => restore?.())
}

const STORAGE_KEY = "keyframery:frontdesk:appearance"

/** Restores and saves the appearance. `visitLanguage` (a page's `?lang=`) applies for this visit only:
    the saved preference keeps the language the person chose, unless they change it during the visit. */
export function useRememberAppearance(visitLanguage: () => Appearance["language"] | null) {
  const { state, actions } = useStore()
  const motion = usePreference(frontdeskMotion)
  const ready = ref(false)
  let visit: { forced: Pick<Appearance, "language" | "dir">; saved: Pick<Appearance, "language" | "dir"> } | null = null

  onMounted(() => {
    try {
      const requestedLanguage = visitLanguage()
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw || requestedLanguage) {
        const saved = raw ? JSON.parse(raw) : {}
        const valid = <T extends string>(values: readonly T[], value: unknown): value is T => values.includes(value as T)
        const a = saved.appearance ?? {}
        const language = valid(languages.map(([v]) => v), a.language) ? a.language : "en"
        const dir = valid(["ltr", "rtl"] as const, a.dir) ? a.dir : language === "ar" ? "rtl" : "ltr"
        if (requestedLanguage) {
          const requestedDir = requestedLanguage === "ar" ? "rtl" : "ltr"
          if (requestedLanguage !== language || requestedDir !== dir) {
            visit = { forced: { language: requestedLanguage, dir: requestedDir }, saved: { language, dir } }
          }
        }
        actions.setAppearance({
          ...DEFAULT_APPEARANCE,
          theme: valid(["light", "dark", "system"] as const, a.theme) ? a.theme : DEFAULT_APPEARANCE.theme,
          sidebar: valid(["inset", "floating", "plain"] as const, a.sidebar) ? a.sidebar : DEFAULT_APPEARANCE.sidebar,
          density: valid(["comfortable", "compact"] as const, a.density) ? a.density : DEFAULT_APPEARANCE.density,
          dir,
          speed: typeof a.speed === "number" && a.speed >= 0.5 && a.speed <= 2 ? a.speed : 1,
          layout: valid(layouts.map(([v]) => v), a.layout) ? a.layout : DEFAULT_APPEARANCE.layout,
          skin: valid(skins.map(([v]) => v), a.skin) ? a.skin : DEFAULT_APPEARANCE.skin,
          cards: valid(cards.map(([v]) => v), a.cards) ? a.cards : DEFAULT_APPEARANCE.cards,
          width: valid(widths.map(([v]) => v), a.width) ? a.width : DEFAULT_APPEARANCE.width,
          accent: valid(accents.map(([v]) => v), a.accent) ? a.accent : DEFAULT_APPEARANCE.accent,
          language,
          ...visit?.forced,
        })
        if (valid(frontdeskMotion.values, saved.motion)) frontdeskMotion.set(saved.motion)
      }
    } catch {
      // The panel still works when storage is blocked or malformed.
    }
    ready.value = true
  })

  watch([ready, visitLanguage], ([isReady, language]) => {
    if (!isReady || !language) return
    const current = state.appearance
    if (current.language === language) return
    visit = { forced: { language, dir: language === "ar" ? "rtl" : "ltr" }, saved: visit?.saved ?? { language: current.language, dir: current.dir } }
    actions.setAppearance({ language })
  }, { flush: "sync" })

  watch([ready, () => state.appearance, () => motion.value.value], ([isReady, current, style]) => {
    if (!isReady) return
    let appearance = current
    const override = visit
    if (override) {
      const same = (side: Pick<Appearance, "language" | "dir">) => appearance.language === side.language && appearance.dir === side.dir
      if (same(override.forced)) appearance = { ...appearance, ...override.saved }
      else if (!same(override.saved)) visit = null
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ appearance, motion: style })) } catch { /* Storage is optional. */ }
  })
}
