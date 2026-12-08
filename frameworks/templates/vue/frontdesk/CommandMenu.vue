<script setup lang="ts">
/* Every accessible page, record and shell action, through the same palette. */
import { Bell, Check, Keyboard, LogOut, Monitor, Moon, PanelLeft, Search, SlidersHorizontal, Sun, Waves } from "@lucide/vue"
import { usePreference } from "@ui-sdk/vue/preferences"
import { computed, ref, watch, type Component } from "vue"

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
} from "@/components/keyframery/command"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { Kbd } from "@/components/keyframery/kbd"

import { frontdeskMotion, type MotionStyleValue } from "./appearance"
import { translate, useLanguage, useListAnnouncement, useT, type Message } from "./i18n"
import { icon } from "./kit"
import { titleOf, useRouter } from "./router"
import { nav } from "./routes"
import { searchRecords } from "./search-records"
import { useShellState } from "./shell-state"
import { useStore } from "./store"

type Row = { value: string; label: string; keywords?: string[]; glyph?: Component; mirror?: boolean; shortcut?: string; current?: boolean; detail?: string; run: () => void }
type Group = { label: string; rows: Row[] }

const RECORDS_PER_GROUP = 8

defineOptions({ inheritAttrs: false })
const props = defineProps<{ onToggleSidebar: () => void }>()
const { open, setOpen } = useShellState()
const router = useRouter()
const { state, actions } = useStore()
const motion = usePreference(frontdeskMotion)
const language = useLanguage()
const t = useT()
const announcement = useListAnnouncement()

/* Records join the list once a search is typed, at most RECORDS_PER_GROUP a kind. Drawing every record on
   open (700+ rows, each with its entrance) froze the first frames. */
const query = ref("")
watch(() => open.command, (now) => { if (!now) query.value = "" })

const groups = computed<Group[]>(() => {
  if (!open.command) return []
  const tr = (label: string) => translate(language.value, label)
  const go = (to: string) => () => router.navigate(to)
  const items = nav.flatMap(({ items }) => items)
  const pages: Row[] = router.routes.filter((route) => route.pattern !== "/verify" && !route.pattern.includes(":") && router.canOpen(route.pattern)).map((route) => {
    const item = items.find(({ to }) => to === route.pattern)
    const title = titleOf(route, { params: {}, query: new URLSearchParams() })
    return { value: `page:${route.pattern}`, label: tr(title), keywords: [title, route.pattern], glyph: item?.icon, run: go(route.pattern) }
  })

  const byType = new Map<Message, Row[]>()
  const words = query.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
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
  ] as const).map(([value, label, glyph]) => ({
    value: `theme:${value}`, label: tr(label), glyph, current: theme === value,
    run: () => actions.setAppearance({ theme: value }),
  }))
  const motions: Row[] = frontdeskMotion.values.map((value: MotionStyleValue) => ({
    value: `motion:${value}`, label: tr(value[0].toUpperCase() + value.slice(1)),
    keywords: ["motion", "animation"], glyph: Waves,
    current: motion.value.value === value, run: () => frontdeskMotion.set(value),
  }))
  const tools: Row[] = [
    { value: "do:sidebar", label: tr("Toggle the sidebar"), glyph: PanelLeft, mirror: true, shortcut: "mod+b", run: props.onToggleSidebar },
    { value: "do:appearance", label: tr("Appearance settings"), keywords: ["theme", "density", "direction", "rtl"], glyph: SlidersHorizontal, run: () => setOpen("appearance", true) },
    { value: "do:read", label: tr("Mark all read"), glyph: Bell, run: () => actions.markNotificationsRead(state.notifications.filter((n) => !n.to || router.canOpen(n.to)).map((n) => n.id)) },
    { value: "do:shortcuts", label: tr("Keyboard shortcuts"), glyph: Keyboard, shortcut: "shift+?", run: () => setOpen("shortcuts", true) },
    { value: "do:signout", label: tr("Sign out"), glyph: LogOut, mirror: true, run: () => setOpen("signOut", true) },
  ]
  return [
    { label: tr("Pages"), rows: pages },
    { label: tr("Actions"), rows: tools },
    ...[...byType].map(([label, rows]) => ({ label: tr(label), rows })),
    { label: tr("Theme"), rows: themes },
    { label: tr("Motion style"), rows: motions },
  ]
})

function run(value: string) {
  const row = groups.value.flatMap((g) => g.rows).find((r) => r.value === value)
  if (!row) return
  setOpen("command", false)
  row.run()
}
</script>

<template>
  <Dialog :open="open.command" @open-change="setOpen('command', $event)">
    <!-- Opened from the keyboard many times a day, so it opens and closes at once (--kf-speed 0). -->
    <DialogBackdrop class="[--kf-speed:0]" />
    <DialogContent class="mt-[min(14vh,120px)] mb-auto p-0 [--dialog-width:560px] [--kf-speed:0]">
      <DialogTitle class="sr-only">{{ t("Search and commands") }}</DialogTitle>
      <Command v-model:query="query" :announcement="announcement" :aria-label="t('Search and commands')" @action="run" class="rounded-none bg-transparent shadow-none dark:shadow-none">
        <CommandSearch>
          <Search v-bind="icon" />
          <CommandInput :aria-label="t('Search and commands')" :placeholder="t('Search pages, records and commands…')" />
        </CommandSearch>
        <CommandEmpty>{{ t("No results found.") }}</CommandEmpty>
        <CommandList class="max-h-[min(400px,60vh)]">
          <CommandGroup v-for="group in groups" :key="group.label">
            <CommandGroupLabel>{{ group.label }}</CommandGroupLabel>
            <CommandItem v-for="row in group.rows" :key="row.value" :value="row.value" :label="row.label" :keywords="row.keywords" :shortcut="row.shortcut" :aria-label="row.current ? `${row.label} · ${t('Current')}` : undefined">
              <CommandItemIcon v-if="row.glyph"><component :is="row.glyph" v-bind="icon" :class="row.mirror ? 'rtl:-scale-x-100' : undefined" /></CommandItemIcon>
              <CommandItemText>{{ row.label }}</CommandItemText>
              <span v-if="row.detail" class="ms-auto shrink-0 ps-3 text-[12px] text-muted-foreground tabular-nums">{{ row.detail }}</span>
              <Check v-if="row.current" v-bind="icon" class="ms-auto shrink-0 text-muted-foreground" />
              <CommandShortcut v-if="row.shortcut" />
            </CommandItem>
          </CommandGroup>
        </CommandList>
        <CommandFooter class="hidden sm:flex">
          <span class="inline-flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            {{ t("to move") }}
          </span>
          <span class="inline-flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            {{ t("to open") }}
          </span>
          <span class="ms-auto inline-flex items-center gap-1.5">
            <Kbd>Esc</Kbd>
            {{ t("to close") }}
          </span>
        </CommandFooter>
      </Command>
    </DialogContent>
  </Dialog>
</template>
