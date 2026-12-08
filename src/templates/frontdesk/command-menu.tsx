"use client"

/* Every accessible page, record and shell action, through the same palette. */

import { Bell, Check, Keyboard, LogOut, Monitor, Moon, PanelLeft, Search, SlidersHorizontal, Sun, Waves } from "lucide-react"
import * as React from "react"

import {
  Command,
  CommandEmpty,
  CommandFooter,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandItemIcon,
  CommandItemText,
  CommandList,
  CommandSearch,
  CommandShortcut,
} from "@/components/ui/command"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"
import { usePreference } from "@ui-sdk/react/preferences"

import { frontdeskMotion, type MotionStyleValue } from "./appearance"
import { translate, useLanguage, useListAnnouncement, useT, type Message } from "./i18n"
import { nav } from "./routes"
import { titleOf, useRouter } from "./router"
import { searchRecords } from "./search-records"
import { useShellState } from "./shell-state"
import { useStore } from "./store"

const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const

type Row = { value: string; label: string; keywords?: string[]; icon?: React.ReactNode; shortcut?: string; current?: boolean; detail?: string; run: () => void }
type Group = { label: string; rows: Row[] }

const RECORDS_PER_GROUP = 8

export function CommandMenu({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  const { open, setOpen } = useShellState()
  const router = useRouter()
  const { state, actions } = useStore()
  const { value: motion } = usePreference(frontdeskMotion)
  const language = useLanguage()
  const t = useT()
  const announcement = useListAnnouncement()

  /* Records join the list once a search is typed, at most RECORDS_PER_GROUP a kind. Drawing every record on
     open (700+ rows, each with its entrance) froze the first frames. */
  const [query, setQuery] = React.useState("")
  React.useEffect(() => { if (!open.command) setQuery("") }, [open.command])

  const groups = React.useMemo<Group[]>(() => {
    if (!open.command) return []
    const tr = (label: string) => translate(language, label)
    const go = (to: string) => () => router.navigate(to)
    const items = nav.flatMap(({ items }) => items)
    const pages: Row[] = router.routes.filter((route) => route.pattern !== "/verify" && !route.pattern.includes(":") && router.canOpen(route.pattern)).map((route) => {
      const item = items.find(({ to }) => to === route.pattern)
      const title = titleOf(route, { params: {}, query: new URLSearchParams() })
      return { value: `page:${route.pattern}`, label: tr(title), keywords: [title, route.pattern], icon: item?.icon ? <item.icon {...icon} /> : null, run: go(route.pattern) }
    })

    const byType = new Map<Message, Row[]>()
    const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
    for (const row of words.length ? searchRecords(state) : []) {
      if (!router.canOpen(row.to)) continue
      const haystack = [row.label, ...(row.keywords ?? [])].join(" ").toLocaleLowerCase()
      if (!words.every((word) => haystack.includes(word))) continue
      if ((byType.get(row.group)?.length ?? 0) >= RECORDS_PER_GROUP) continue
      const rows = byType.get(row.group) ?? []
      rows.push({ value: `${row.group}:${row.id}`, label: row.label, keywords: row.keywords, run: go(row.to) })
      byType.set(row.group, rows)
    }

    const theme = state.appearance.theme
    const themes: Row[] = ([
      ["light", "Light", Sun], ["dark", "Dark", Moon], ["system", "System", Monitor],
    ] as const).map(([value, label, Glyph]) => ({
      value: `theme:${value}`, label: tr(label), icon: <Glyph {...icon} />, current: theme === value,
      run: () => actions.setAppearance({ theme: value }),
    }))
    const motions: Row[] = frontdeskMotion.values.map((value: MotionStyleValue) => ({
      value: `motion:${value}`, label: tr(value[0].toUpperCase() + value.slice(1)),
      keywords: ["motion", "animation"], icon: <Waves {...icon} />,
      current: motion === value, run: () => frontdeskMotion.set(value),
    }))
    const tools: Row[] = [
      { value: "do:sidebar", label: tr("Toggle the sidebar"), icon: <PanelLeft {...icon} className="rtl:-scale-x-100" />, shortcut: "mod+b", run: onToggleSidebar },
      { value: "do:appearance", label: tr("Appearance settings"), keywords: ["theme", "density", "direction", "rtl"], icon: <SlidersHorizontal {...icon} />, run: () => setOpen("appearance", true) },
      { value: "do:read", label: tr("Mark all read"), icon: <Bell {...icon} />, run: () => actions.markNotificationsRead(state.notifications.filter((n) => !n.to || router.canOpen(n.to)).map((n) => n.id)) },
      { value: "do:shortcuts", label: tr("Keyboard shortcuts"), icon: <Keyboard {...icon} />, shortcut: "shift+?", run: () => setOpen("shortcuts", true) },
      { value: "do:signout", label: tr("Sign out"), icon: <LogOut {...icon} className="rtl:-scale-x-100" />, run: () => setOpen("signOut", true) },
    ]
    return [
      { label: tr("Pages"), rows: pages },
      { label: tr("Actions"), rows: tools },
      ...[...byType].map(([label, rows]) => ({ label: tr(label), rows })),
      { label: tr("Theme"), rows: themes },
      { label: tr("Motion style"), rows: motions },
    ]
  }, [open.command, query, language, router, state, actions, motion, onToggleSidebar, setOpen])

  const run = (value: string) => {
    const row = groups.flatMap((g) => g.rows).find((r) => r.value === value)
    if (!row) return
    setOpen("command", false)
    row.run()
  }

  return (
    <Dialog open={open.command} onOpenChange={(next) => setOpen("command", next)}>
      {/* Opened from the keyboard many times a day, so it opens and closes at once (--kf-speed 0). */}
      <DialogBackdrop className="[--kf-speed:0]" />
      <DialogContent className="mt-[min(14vh,120px)] mb-auto p-0 [--dialog-width:560px] [--kf-speed:0]">
        <DialogTitle className="sr-only">{t("Search and commands")}</DialogTitle>
        <Command announcement={announcement} aria-label={t("Search and commands")} onAction={run} className="rounded-none bg-transparent shadow-none dark:shadow-none">
          <CommandSearch>
            <Search {...icon} />
            <CommandInput onChange={(event) => setQuery(event.currentTarget.value)} aria-label={t("Search and commands")} placeholder={t("Search pages, records and commands…")} />
          </CommandSearch>
          <CommandEmpty>{t("No results found.")}</CommandEmpty>
          <CommandList className="max-h-[min(400px,60vh)]">
            {groups.map((group) => (
              <CommandGroup key={group.label}>
                <CommandGroupLabel>{group.label}</CommandGroupLabel>
                {group.rows.map((row) => (
                  <CommandItem key={row.value} value={row.value} label={row.label} keywords={row.keywords} shortcut={row.shortcut} aria-label={row.current ? `${row.label} · ${t("Current")}` : undefined}>
                    {row.icon && <CommandItemIcon>{row.icon}</CommandItemIcon>}
                    <CommandItemText>{row.label}</CommandItemText>
                    {row.detail && <span className="ms-auto shrink-0 ps-3 text-[12px] text-muted-foreground tabular-nums">{row.detail}</span>}
                    {row.current && <Check {...icon} className="ms-auto shrink-0 text-muted-foreground" />}
                    {row.shortcut && <CommandShortcut />}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <CommandFooter className="hidden sm:flex">
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd>
              {t("to move")}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Kbd>↵</Kbd>
              {t("to open")}
            </span>
            <span className="ms-auto inline-flex items-center gap-1.5">
              <Kbd>Esc</Kbd>
              {t("to close")}
            </span>
          </CommandFooter>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
