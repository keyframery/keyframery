<script lang="ts">
  /* Every accessible page, record and shell action, through the same palette. */
  import { Bell, Check, Keyboard, LogOut, type LucideIcon, Monitor, Moon, PanelLeft, Search, SlidersHorizontal, Sun, Waves } from "@lucide/svelte"
  import { usePreference } from "@ui-sdk/svelte/preferences"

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
  } from "$lib/components/keyframery/command"
  import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Kbd } from "$lib/components/keyframery/kbd"

  import { frontdeskMotion, type MotionStyleValue } from "./appearance-effects.svelte"
  import { translate, useLanguage, useListAnnouncement, useT, type Message } from "./i18n"
  import { icon } from "./kit"
  import { nav } from "./routes"
  import { titleOf, useRouter } from "./router.svelte"
  import { searchRecords } from "./search-records"
  import { useShellState } from "./shell-state.svelte"
  import { useStore } from "./store.svelte"

  type Row = { value: string; label: string; keywords?: string[]; icon?: LucideIcon; iconClass?: string; shortcut?: string; current?: boolean; detail?: string; run: () => void }
  type Group = { label: string; rows: Row[] }

  const RECORDS_PER_GROUP = 8

  let { onToggleSidebar }: { onToggleSidebar: () => void } = $props()
  const shell = useShellState()
  const router = useRouter()
  const store = useStore()
  const preference = usePreference(frontdeskMotion)
  const language = useLanguage()
  const t = useT()
  const announcement = useListAnnouncement()

  /* Records join the list once a search is typed, at most RECORDS_PER_GROUP a kind. Drawing every record on
     open (700+ rows, each with its entrance) froze the first frames. */
  let query = $state("")
  $effect(() => { if (!shell.open.command) query = "" })

  let groups: Group[] = $derived.by(() => {
    if (!shell.open.command) return []
    const { state, actions } = store
    const motion = preference.current.value
    const tr = (label: string) => translate(language(), label)
    const go = (to: string) => () => router.navigate(to)
    const items = nav.flatMap(({ items }) => items)
    const pages: Row[] = router.routes.filter(({ pattern, deferred }) =>
      !deferred && pattern !== "/verify" && !pattern.includes(":") && router.canOpen(pattern),
    ).map((route) => {
      const item = items.find(({ to }) => to === route.pattern)
      const title = titleOf(route, { params: {}, query: new URLSearchParams() })
      return { value: `page:${route.pattern}`, label: tr(title), keywords: [title, route.pattern], icon: item?.icon, run: go(route.pattern) }
    })

    const byType = new Map<Message, Row[]>()
    const words = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean)
    for (const row of words.length ? searchRecords(state) : []) {
      if (!router.canOpen(row.to) || !router.isReady(row.to)) continue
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
      value: `theme:${value}`, label: tr(label), icon: glyph, current: theme === value,
      run: () => actions.setAppearance({ theme: value }),
    }))
    const motions: Row[] = frontdeskMotion.values.map((value: MotionStyleValue) => ({
      value: `motion:${value}`, label: tr(value[0].toUpperCase() + value.slice(1)),
      keywords: ["motion", "animation"], icon: Waves,
      current: motion === value, run: () => frontdeskMotion.set(value),
    }))
    const tools: Row[] = [
      { value: "do:sidebar", label: tr("Toggle the sidebar"), icon: PanelLeft, iconClass: "rtl:-scale-x-100", shortcut: "mod+b", run: onToggleSidebar },
      { value: "do:appearance", label: tr("Appearance settings"), keywords: ["theme", "density", "direction", "rtl"], icon: SlidersHorizontal, run: () => shell.setOpen("appearance", true) },
      { value: "do:read", label: tr("Mark all read"), icon: Bell, run: () => actions.markNotificationsRead(state.notifications.filter((n) => !n.to || router.canOpen(n.to)).map((n) => n.id)) },
      { value: "do:shortcuts", label: tr("Keyboard shortcuts"), icon: Keyboard, shortcut: "shift+?", run: () => shell.setOpen("shortcuts", true) },
      { value: "do:signout", label: tr("Sign out"), icon: LogOut, iconClass: "rtl:-scale-x-100", run: () => shell.setOpen("signOut", true) },
    ]
    return [
      { label: tr("Pages"), rows: pages },
      { label: tr("Actions"), rows: tools },
      ...[...byType].map(([label, rows]) => ({ label: tr(label), rows })),
      { label: tr("Theme"), rows: themes },
      { label: tr("Motion style"), rows: motions },
    ]
  })

  const run = (value: string) => {
    const row = groups.flatMap((g) => g.rows).find((r) => r.value === value)
    if (!row) return
    shell.setOpen("command", false)
    row.run()
  }
</script>

<Dialog open={shell.open.command} onOpenChange={(next) => shell.setOpen("command", next)}>
  <!-- Opened from the keyboard many times a day, so it opens and closes at once (--kf-speed 0). -->
  <DialogBackdrop class="[--kf-speed:0]" />
  <DialogContent class="mt-[min(14vh,120px)] mb-auto p-0 [--dialog-width:560px] [--kf-speed:0]">
    <DialogTitle class="sr-only">{t("Search and commands")}</DialogTitle>
    <Command bind:query announcement={announcement()} aria-label={t("Search and commands")} onAction={run} class="rounded-none bg-transparent shadow-none dark:shadow-none">
      <CommandSearch>
        <Search {...icon} />
        <CommandInput aria-label={t("Search and commands")} placeholder={t("Search pages, records and commands…")} />
      </CommandSearch>
      <CommandEmpty>{t("No results found.")}</CommandEmpty>
      <CommandList class="max-h-[min(400px,60vh)]">
        {#each groups as group (group.label)}
          <CommandGroup>
            <CommandGroupLabel>{group.label}</CommandGroupLabel>
            {#each group.rows as row (row.value)}
              {@const Glyph = row.icon}
              <CommandItem value={row.value} label={row.label} keywords={row.keywords} shortcut={row.shortcut} aria-label={row.current ? `${row.label} · ${t("Current")}` : undefined}>
                {#if Glyph}<CommandItemIcon><Glyph {...icon} class={row.iconClass} /></CommandItemIcon>{/if}
                <CommandItemText>{row.label}</CommandItemText>
                {#if row.detail}<span class="ms-auto shrink-0 ps-3 text-[12px] text-muted-foreground tabular-nums">{row.detail}</span>{/if}
                {#if row.current}<Check {...icon} class="ms-auto shrink-0 text-muted-foreground" />{/if}
                {#if row.shortcut}<CommandShortcut />{/if}
              </CommandItem>
            {/each}
          </CommandGroup>
        {/each}
      </CommandList>
      <CommandFooter class="hidden sm:flex">
        <span class="inline-flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          {t("to move")}
        </span>
        <span class="inline-flex items-center gap-1.5">
          <Kbd>↵</Kbd>
          {t("to open")}
        </span>
        <span class="ms-auto inline-flex items-center gap-1.5">
          <Kbd>Esc</Kbd>
          {t("to close")}
        </span>
      </CommandFooter>
    </Command>
  </DialogContent>
</Dialog>
