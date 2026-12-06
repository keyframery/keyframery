"use client"

/* How the admin looks and moves: theme, sidebar style, density, reading direction, motion style
   and motion speed. The store holds all of it except the motion style, which is a UI SDK
   preference (`frontdeskMotion`) so every Keyframery component, popups included, follows it.
   It remembers choices on this device.

   `useApplyAppearance` puts the choices on the page; `AppearanceDrawer` is the settings sheet. */

import { createPreference } from "@ui-sdk/core"
import { usePreference } from "@ui-sdk/react/preferences"
import { Monitor, Moon, RotateCcw, Sun } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { cn } from "@/lib/utils"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/ui/slider"

import { localeForLanguage } from "./format"
import { translate, useT, type Message } from "./i18n"
import { useShellState } from "./shell-state"
import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store"

const motionLabels = {
  subtle: "Subtle", calm: "Calm", springy: "Springy", snappy: "Snappy", playful: "Playful",
} as const

export type MotionStyleValue = keyof typeof motionLabels

// Apply the attribute in useApplyAppearance so a Next.js layout can hydrate first.
export const frontdeskMotion = createPreference({
  values: Object.keys(motionLabels) as MotionStyleValue[],
  defaultValue: "subtle",
  attribute: "data-motion",
  global: false,
})

/* Each style's own speed, from the motion tokens. The speed setting multiplies it. */
const STYLE_SPEED: Record<MotionStyleValue, number> = { subtle: 0.7, calm: 1.35, springy: 1, snappy: 0.6, playful: 1.15 }

/** Puts the appearance on <html>: the `dark` class, `dir`, and `--kf-speed`. Restores what was there when the admin unmounts. */
export function useApplyAppearance(appearance: Appearance) {
  const { value: motion } = usePreference(frontdeskMotion)

  React.useEffect(() => {
    const html = document.documentElement
    const before = {
      dark: html.classList.contains("dark"), scheme: html.style.colorScheme, dir: html.getAttribute("dir"),
      motion: html.getAttribute("data-motion"), speed: html.style.getPropertyValue("--kf-speed"),
      lang: html.lang, accent: html.getAttribute("data-fd-accent"),
    }
    return () => {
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
  }, [])

  React.useEffect(() => {
    const html = document.documentElement
    const query = window.matchMedia("(prefers-color-scheme: dark)")
    const apply = () => {
      const dark = appearance.theme === "dark" || (appearance.theme === "system" && query.matches)
      html.classList.toggle("dark", dark)
      html.style.colorScheme = dark ? "dark" : "light"
    }
    apply()
    if (appearance.theme !== "system") return
    query.addEventListener("change", apply)
    return () => query.removeEventListener("change", apply)
  }, [appearance.theme])

  React.useEffect(() => {
    const html = document.documentElement
    html.setAttribute("dir", appearance.dir)
    html.setAttribute("data-fd-accent", appearance.accent)
    html.lang = appearance.language
  }, [appearance.dir, appearance.accent, appearance.language])

  React.useEffect(() => {
    const html = document.documentElement
    html.setAttribute("data-motion", motion)
    html.style.setProperty("--kf-speed", String(+(STYLE_SPEED[motion] * appearance.speed).toFixed(3)))
  }, [motion, appearance.speed])
}

const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

function Section({ title, hint, changed, onReset, children }: { title: Message; hint: Message; changed: boolean; onReset: () => void; children: React.ReactNode }) {
  const id = React.useId()
  const t = useT()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3 py-5 first:pt-4">
      <div className="flex min-h-7 items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h3 id={id} className="text-[13px] leading-none font-semibold">
            {t(title)}
          </h3>
          <p className="text-[12px] leading-[1.4] text-muted-foreground">{t(hint)}</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          aria-label={`${t("Reset")} · ${t(title)}`}
          disabled={!changed}
          onClick={onReset}
          className="-me-1.5 shrink-0 text-muted-foreground transition-opacity data-disabled:opacity-0"
        >
          <RotateCcw />
          {t("Reset")}
        </Button>
      </div>
      {children}
    </section>
  )
}

/* Full width segmented controls, one item per choice, the same height everywhere. */
/* The items share the row, and so do their copies inside the key (see segmented-control.tsx). */
const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"

export function AppearanceDrawer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { state, actions } = useStore()
  const t = useT()
  const a = state.appearance
  const { value: motion } = usePreference(frontdeskMotion)
  const set = actions.setAppearance
  const changed = (Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).some((k) => a[k] !== DEFAULT_APPEARANCE[k]) || motion !== "subtle"

  /* Close the drawer after changing how things move, and the page plays its arrival again in the new style. */
  const { replayPage } = useShellState()
  const atOpen = React.useRef({ motion, speed: a.speed })
  React.useEffect(() => {
    if (open) atOpen.current = { motion, speed: a.speed }
    // Only when it opens: what was set then is what a change is measured against.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const close = (next: boolean) => {
    if (!next && (atOpen.current.motion !== motion || atOpen.current.speed !== a.speed)) replayPage()
    onOpenChange(next)
  }

  return (
    <Drawer open={open} onOpenChange={close} side="end">
      <DrawerBackdrop />
      <DrawerContent aria-label={t("Appearance")} className="[--drawer-width:400px]">
        <DrawerHeader className="flex-row items-start justify-between gap-3 px-6 pt-6">
          <div className="flex flex-col gap-1">
            <DrawerTitle>{t("Appearance")}</DrawerTitle>
            <DrawerDescription>{t("How Frontdesk looks and moves on this device.")}</DrawerDescription>
          </div>
        </DrawerHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
          <AppearanceSections />
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-border px-6 pt-4">
          <p className="text-[12px] text-muted-foreground">{t(changed ? "Some settings differ from the defaults." : "Everything is on its default.")}</p>
          <Button
            disabled={!changed}
            onClick={() => {
              set(DEFAULT_APPEARANCE)
              frontdeskMotion.set("subtle")
            }}
          >
            <RotateCcw {...icon} />
            {t("Reset all")}
          </Button>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

const layouts = [["vertical", "Vertical"], ["compact", "Compact"], ["horizontal", "Horizontal"], ["two-column", "Two-column"]] as const
const skins = [["default", "Default"], ["semi-dark", "Semi-dark"]] as const
const cards = [["bordered", "Bordered"], ["shadowed", "Shadowed"]] as const
const widths = [["full", "Full"], ["boxed", "Boxed"]] as const
const accents = [["teal", "Teal"], ["blue", "Blue"], ["green", "Green"], ["amber", "Amber"], ["rose", "Rose"], ["slate", "Slate"]] as const
const languages = [["en", "English"], ["es", "Español"], ["ar", "العربية"]] as const

type ChoiceField = "layout" | "skin" | "cards" | "width" | "accent" | "language"

function AppearanceChoice<K extends ChoiceField>({ field, title, hint, options }: {
  field: K
  title: Message
  hint: Message
  options: readonly (readonly [Appearance[K], Message | "English" | "Español" | "العربية"])[]
}) {
  const { state, actions } = useStore()
  const t = useT()
  const update = (value: Appearance[K]) => {
    actions.setAppearance(field === "language"
      ? { language: value as Appearance["language"], dir: value === "ar" ? "rtl" : "ltr" }
      : { [field]: value })
  }
  const segments = (choices: typeof options, label = t(title)) => (
    <SegmentedControl aria-label={label} value={state.appearance[field]} onValueChange={(value) => {
      const match = choices.find(([id]) => id === value)
      if (match) update(match[0])
    }} className={cn(fill, "[--segmented-control-item-padding:0.375rem]")}>
      {choices.map(([id, label]) => (
        <SegmentedControlItem key={id} value={id}>
          {field === "accent" && <span aria-hidden data-accent-swatch={id} className="size-2 shrink-0 rounded-full bg-[var(--fd-swatch)]" />}
          {label === "English" || label === "Español" || label === "العربية" ? label : t(label)}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  )
  return (
    <Section title={title} hint={hint} changed={state.appearance[field] !== DEFAULT_APPEARANCE[field]} onReset={() => update(DEFAULT_APPEARANCE[field])}>
      {field === "accent" ? <>
        {segments(options.slice(0, 3), translate(state.appearance.language, "Accent, first row"))}
        {segments(options.slice(3), translate(state.appearance.language, "Accent, second row"))}
      </> : segments(options)}
    </Section>
  )
}

const STORAGE_KEY = "keyframery:frontdesk:appearance"

/** Restores and saves the appearance. `visitLanguage` (a page's `?lang=`) applies for this visit only:
    the saved preference keeps the language the person chose, unless they change it during the visit. */
export function useRememberAppearance(visitLanguage: Appearance["language"] | null = null) {
  const { state, actions } = useStore()
  const { value: motion } = usePreference(frontdeskMotion)
  const [ready, setReady] = React.useState(false)
  const current = React.useRef(state.appearance)
  current.current = state.appearance
  const visit = React.useRef<{ forced: Pick<Appearance, "language" | "dir">; saved: Pick<Appearance, "language" | "dir"> } | null>(null)

  React.useEffect(() => {
    try {
      const requested = new URLSearchParams(window.location.search).get("lang")
      const requestedLanguage = languages.find(([value]) => value === requested)?.[0]
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw || requestedLanguage) {
        const saved = raw ? JSON.parse(raw) : {}
        const valid = <T extends string>(values: readonly T[], value: unknown): value is T => values.includes(value as T)
        const a = saved.appearance ?? {}
        const language = requestedLanguage ?? (valid(languages.map(([v]) => v), a.language) ? a.language : "en")
        actions.setAppearance({
          ...DEFAULT_APPEARANCE,
          theme: valid(["light", "dark", "system"] as const, a.theme) ? a.theme : DEFAULT_APPEARANCE.theme,
          sidebar: valid(["inset", "floating", "plain"] as const, a.sidebar) ? a.sidebar : DEFAULT_APPEARANCE.sidebar,
          density: valid(["comfortable", "compact"] as const, a.density) ? a.density : DEFAULT_APPEARANCE.density,
          dir: !requestedLanguage && valid(["ltr", "rtl"] as const, a.dir) ? a.dir : language === "ar" ? "rtl" : "ltr",
          speed: typeof a.speed === "number" && a.speed >= 0.5 && a.speed <= 2 ? a.speed : 1,
          layout: valid(layouts.map(([v]) => v), a.layout) ? a.layout : DEFAULT_APPEARANCE.layout,
          skin: valid(skins.map(([v]) => v), a.skin) ? a.skin : DEFAULT_APPEARANCE.skin,
          cards: valid(cards.map(([v]) => v), a.cards) ? a.cards : DEFAULT_APPEARANCE.cards,
          width: valid(widths.map(([v]) => v), a.width) ? a.width : DEFAULT_APPEARANCE.width,
          accent: valid(accents.map(([v]) => v), a.accent) ? a.accent : DEFAULT_APPEARANCE.accent,
          language,
        })
        if (valid(frontdeskMotion.values, saved.motion)) frontdeskMotion.set(saved.motion)
      }
    } catch {
      // The panel still works when storage is blocked or malformed.
    }
    setReady(true)
  }, [actions])

  React.useEffect(() => {
    if (!ready || !visitLanguage) return
    const { language, dir } = current.current
    if (language === visitLanguage) return
    visit.current = { forced: { language: visitLanguage, dir: visitLanguage === "ar" ? "rtl" : "ltr" }, saved: visit.current?.saved ?? { language, dir } }
    actions.setAppearance({ language: visitLanguage })
  }, [ready, visitLanguage, actions])

  React.useEffect(() => {
    if (!ready) return
    let appearance = state.appearance
    const override = visit.current
    if (override) {
      const same = (side: Pick<Appearance, "language" | "dir">) => appearance.language === side.language && appearance.dir === side.dir
      if (same(override.forced)) appearance = { ...appearance, ...override.saved }
      else if (!same(override.saved)) visit.current = null
    }
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ appearance, motion })) } catch { /* Storage is optional. */ }
  }, [ready, state.appearance, motion])
}

/** Every appearance setting, each with its own reset. The drawer shows them as one column; Settings › Appearance
    has the room for two, so it asks for the look (theme, sidebar, density, direction) and the motion apart. */
export function AppearanceSections({ className, group }: { className?: string; group?: "look" | "motion" }) {
  const { state, actions } = useStore()
  const t = useT()
  const a = state.appearance
  const { value: motion } = usePreference(frontdeskMotion)
  const set = actions.setAppearance
  return (
    <div className={cn("flex flex-col divide-y divide-border", className)}>
      {group !== "motion" && (
        <>
          <AppearanceChoice field="layout" title="Layout" hint="Choose where navigation sits." options={layouts} />
          <Section title="Theme" hint="System follows your device." changed={a.theme !== DEFAULT_APPEARANCE.theme} onReset={() => set({ theme: DEFAULT_APPEARANCE.theme })}>
            <SegmentedControl aria-label={t("Theme")} value={a.theme} onValueChange={(v) => v && set({ theme: v as Appearance["theme"] })} className={fill}>
              <SegmentedControlItem value="light">
                <Sun {...icon} />
                {t("Light")}
              </SegmentedControlItem>
              <SegmentedControlItem value="dark">
                <Moon {...icon} />
                {t("Dark")}
              </SegmentedControlItem>
              <SegmentedControlItem value="system">
                <Monitor {...icon} />
                {t("System")}
              </SegmentedControlItem>
            </SegmentedControl>
          </Section>
          <Section title="Sidebar" hint="Choose how the sidebar sits beside the page." changed={a.sidebar !== DEFAULT_APPEARANCE.sidebar} onReset={() => set({ sidebar: DEFAULT_APPEARANCE.sidebar })}>
            <SegmentedControl aria-label={t("Sidebar")} value={a.sidebar} onValueChange={(v) => v && set({ sidebar: v as Appearance["sidebar"] })} className={fill}>
              <SegmentedControlItem value="inset">{t("Inset")}</SegmentedControlItem>
              <SegmentedControlItem value="floating">{t("Floating")}</SegmentedControlItem>
              <SegmentedControlItem value="plain">{t("Plain")}</SegmentedControlItem>
            </SegmentedControl>
          </Section>
          <AppearanceChoice field="skin" title="Sidebar skin" hint="Set the sidebar’s surface color." options={skins} />
          <AppearanceChoice field="cards" title="Cards" hint="Choose how cards sit on the page." options={cards} />
          <AppearanceChoice field="width" title="Content width" hint="Set the reading width on wide screens." options={widths} />
          <AppearanceChoice field="accent" title="Accent color" hint="Used in charts, highlights and markers." options={accents} />
          <AppearanceChoice field="language" title="Language" hint="Choose the interface language." options={languages} />
          <Section title="Density" hint="Compact fits more rows on a screen." changed={a.density !== DEFAULT_APPEARANCE.density} onReset={() => set({ density: DEFAULT_APPEARANCE.density })}>
            <SegmentedControl aria-label={t("Density")} value={a.density} onValueChange={(v) => v && set({ density: v as Appearance["density"] })} className={fill}>
              <SegmentedControlItem value="comfortable">{t("Comfortable")}</SegmentedControlItem>
              <SegmentedControlItem value="compact">{t("Compact")}</SegmentedControlItem>
            </SegmentedControl>
          </Section>
          <Section title="Direction" hint="Right to left mirrors the whole admin." changed={a.dir !== DEFAULT_APPEARANCE.dir} onReset={() => set({ dir: DEFAULT_APPEARANCE.dir })}>
            <SegmentedControl aria-label={t("Direction")} value={a.dir} onValueChange={(v) => v && set({ dir: v as Appearance["dir"] })} className={fill}>
              <SegmentedControlItem value="ltr">{t("Left to right")}</SegmentedControlItem>
              <SegmentedControlItem value="rtl">{t("Right to left")}</SegmentedControlItem>
            </SegmentedControl>
          </Section>
        </>
      )}
      {group !== "look" && (
        <>
          <Section title="Motion style" hint="How every panel, menu and number moves." changed={motion !== "subtle"} onReset={() => frontdeskMotion.set("subtle")}>
            <SegmentedControl
              aria-label={t("Motion style")}
              value={motion}
              onValueChange={(next, details) => {
                if (next) frontdeskMotion.set(next as MotionStyleValue, { reason: "press", event: details.event })
              }}
              className={cn(fill, "[--segmented-control-item-padding:0.375rem]")}
            >
              {frontdeskMotion.values.map((value) => (
                <SegmentedControlItem key={value} value={value}>{t(motionLabels[value])}</SegmentedControlItem>
              ))}
            </SegmentedControl>
            <MotionPreview motion={motion} speed={a.speed} />
          </Section>
          <Section title="Motion speed" hint="Slower or quicker than the style's own pace." changed={a.speed !== DEFAULT_APPEARANCE.speed} onReset={() => set({ speed: DEFAULT_APPEARANCE.speed })}>
            <Slider
              aria-label={t("Motion speed")}
              value={a.speed}
              min={0.5}
              max={2}
              step={0.25}
              onValueChange={(v) => set({ speed: Array.isArray(v) ? v[0] : (v as number) })}
              locale={localeForLanguage(a.language)}
              format={{ maximumFractionDigits: 2 }}
              className="flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between text-[12px] text-muted-foreground">
                <span>{t("Quicker")}</span>
                <span className="font-medium text-foreground tabular-nums">
                  <SliderValue>{(state) => `${state.text}×`}</SliderValue>
                </span>
                <span>{t("Slower")}</span>
              </div>
              <SliderControl>
                <SliderTrack>
                  <SliderIndicator />
                  <SliderThumb aria-label={t("Motion speed")} />
                </SliderTrack>
              </SliderControl>
            </Slider>
          </Section>
        </>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ the motion preview */

/* Keyframes for the preview. Every duration is multiplied by --kf-speed and every easing is a house token, so the
   preview moves exactly as the admin's own panels, menus and numbers do in the chosen style. */
const previewKeyframes = `
@keyframes fd-preview-rise { from { opacity: 0; translate: 0 14px; scale: 0.96 } to { opacity: 1; translate: 0 0; scale: 1 } }
@keyframes fd-preview-pop { from { opacity: 0; scale: 0.4 } to { opacity: 1; scale: 1 } }
@keyframes fd-preview-fill { from { scale: 0 1 } to { scale: 1 1 } }
@keyframes fd-preview-slide { from { translate: 0 0 } to { translate: var(--fd-preview-travel) 0 } }`

/** A small order card that arrives, gets its badge, fills its bar and slides its key, in the chosen style.
    It plays again on every change and on "Play again". Decorative: the switcher above is the control. */
function MotionPreview({ motion, speed }: { motion: MotionStyleValue; speed: number }) {
  const translate = useT()
  const [run, setRun] = React.useState(0)
  const t = (ms: number) => `calc(${ms}ms*var(--kf-speed,1))`
  return (
    <div className="mt-3 flex flex-col gap-2">
      <style href="fd-motion-preview" precedence="default">
        {previewKeyframes}
      </style>
      <div
        aria-hidden
        key={`${motion}-${speed}-${run}`}
        className="relative h-[92px] overflow-hidden rounded-[12px] bg-[color-mix(in_oklab,var(--muted)_70%,transparent)] p-3 shadow-[inset_0_0_0_1px_var(--border)]"
      >
        <div
          className="flex h-full flex-col justify-between rounded-[9px] bg-background p-2.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.12)] motion-reduce:animate-none! dark:bg-card dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
          style={{ animation: `fd-preview-rise ${t(560)} var(--ease-spring) both` }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold tabular-nums">INV-1482</span>
            <span
              className="rounded-full bg-[color-mix(in_oklch,oklch(0.62_0.16_150)_16%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[color:color-mix(in_oklch,oklch(0.62_0.16_150)_82%,var(--foreground))] motion-reduce:animate-none!"
              style={{ animation: `fd-preview-pop ${t(420)} var(--ease-pop) ${t(260)} both` }}
            >
              {translate("Paid")}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <span
                className="block h-full origin-left rounded-full bg-[var(--chart-1)] motion-reduce:animate-none! rtl:origin-right"
                style={{ animation: `fd-preview-fill ${t(700)} var(--ease-house) ${t(380)} both` }}
              />
            </span>
            <span className="relative h-4 w-8 shrink-0 rounded-full bg-[var(--chart-1)] [--fd-preview-travel:16px] rtl:[--fd-preview-travel:-16px]">
              <span
                className="absolute top-0.5 left-0.5 size-3 rounded-full bg-background motion-reduce:animate-none! rtl:right-0.5 rtl:left-auto"
                style={{ animation: `fd-preview-slide ${t(380)} var(--ease-spring) ${t(620)} both` }}
              />
            </span>
          </div>
        </div>
      </div>
      <div className="flex justify-end">
        <Button size="sm" variant="ghost" onClick={() => setRun((n) => n + 1)}>
          <RotateCcw {...icon} />
          {translate("Play preview")}
        </Button>
      </div>
    </div>
  )
}
