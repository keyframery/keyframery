<script setup lang="ts">
/* The command menu searches pages, orders, customers, products and shop actions. */
import { ArrowRight, Bell, Check, CircleAlert, Download, Keyboard, LogOut, Monitor, Moon, Package, PanelLeft, Search, ShoppingBag, SlidersHorizontal, Sun, UserRound, Waves } from "@lucide/vue"
import { computed, type Component } from "vue"

import { Command, CommandEmpty, CommandFooter, CommandGroup, CommandGroupLabel, CommandInput, CommandItem, CommandItemIcon, CommandItemText, CommandList, CommandSearch, CommandShortcut } from "@/components/keyframery/command"
import { Dialog, DialogBackdrop, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { Kbd } from "@/components/keyframery/kbd"
import { motionStyles, usePreference } from "@/components/keyframery/motion-style"

import { backroomMotion } from "./appearance"
import { downloadOrdersCsv } from "./export"
import { money } from "./format"
import { icon } from "./kit"
import { useRouter } from "./router"
import { nav } from "./routes"
import { useShellState } from "./shell-state"
import { customerOf, useStore } from "./store"

defineOptions({ inheritAttrs: false })
const { onToggleSidebar } = defineProps<{ onToggleSidebar: () => void }>()
const { open, setOpen } = useShellState()
const router = useRouter()
const { state, actions, toaster } = useStore()
const motion = usePreference(backroomMotion)

type Row = {
  value: string
  label: string
  keywords?: string[]
  glyph?: Component
  mirrorGlyph?: boolean
  shortcut?: string
  current?: boolean
  detail?: string
  run: () => void
}
type Group = { label: string; rows: Row[] }

const groups = computed<Group[]>(() => {
  const go = (to: string) => () => router.navigate(to)
  const pages: Row[] = []
  for (const group of nav) {
    for (const item of group.items) {
      if (!router.exists(item.to)) continue
      pages.push({ value: `page:${item.to}`, label: item.label, keywords: item.keywords, glyph: item.icon, run: go(item.to) })
      for (const child of item.children ?? []) {
        if (child.to !== item.to && router.exists(child.to)) {
          pages.push({ value: `page:${child.to}`, label: `${item.label} › ${child.label}`, glyph: item.icon, run: go(child.to) })
        }
      }
    }
  }
  if (router.exists("/")) pages.splice(1, 0, { value: "page:/?tab=analytics", label: "Dashboard › Analytics", keywords: ["sessions", "traffic", "conversion"], glyph: ArrowRight, mirrorGlyph: true, run: go("/?tab=analytics") })
  pages.push({ value: "page:errors", label: "Error pages › Not found", keywords: ["404", "error"], glyph: CircleAlert, run: go("/errors/404") })

  const recent = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
  const orders: Row[] = recent
    .filter((o) => router.exists(`/orders/${o.number}`))
    .map((o) => ({ value: `order:${o.number}`, label: `#${o.number} · ${customerOf(state, o.customerId)?.name ?? ""}`, detail: money(o.total), keywords: [String(o.number)], glyph: ShoppingBag, run: go(`/orders/${o.number}`) }))
  const customers: Row[] = state.customers
    .filter((c) => router.exists(`/customers/${c.id}`))
    .map((c) => ({ value: `customer:${c.id}`, label: c.company ? `${c.name} · ${c.company}` : c.name, keywords: [c.email], glyph: UserRound, run: go(`/customers/${c.id}`) }))
  const products: Row[] = state.products
    .filter((p) => router.exists(`/products/${p.id}`))
    .map((p) => ({ value: `product:${p.id}`, label: p.name, keywords: [p.collection], glyph: Package, run: go(`/products/${p.id}`) }))

  const theme = state.appearance.theme
  const themes: Row[] = ([
    ["light", "Light theme", Sun],
    ["dark", "Dark theme", Moon],
    ["system", "System theme", Monitor],
  ] as const).map(([value, label, glyph]) => ({
    value: `theme:${value}`, label, keywords: ["appearance", "mode"], glyph, current: theme === value, run: () => actions.setAppearance({ theme: value }),
  }))
  const currentMotion = motion.value.value
  const motions: Row[] = motionStyles.map((value) => ({
    value: `motion:${value}`,
    label: `${value[0].toUpperCase()}${value.slice(1)} motion`,
    keywords: ["motion style", "animation"],
    glyph: Waves,
    current: currentMotion === value,
    run: () => backroomMotion.set(value),
  }))
  const tools: Row[] = [
    { value: "do:sidebar", label: "Toggle the sidebar", glyph: PanelLeft, mirrorGlyph: true, shortcut: "mod+b", run: onToggleSidebar },
    { value: "do:appearance", label: "Appearance settings", keywords: ["theme", "density", "direction", "rtl"], glyph: SlidersHorizontal, run: () => setOpen("appearance", true) },
    {
      value: "do:export",
      label: `Export the last ${state.period} days of orders`,
      keywords: ["csv", "download"],
      glyph: Download,
      run: () => {
        const { rows, name } = downloadOrdersCsv(state, state.period)
        toaster.success(`Exported ${rows} orders`, { description: name })
      },
    },
    { value: "do:read", label: "Mark all notifications as read", glyph: Bell, run: () => actions.markNotificationsRead("all") },
    { value: "do:shortcuts", label: "Keyboard shortcuts", glyph: Keyboard, shortcut: "shift+?", run: () => setOpen("shortcuts", true) },
    { value: "do:signout", label: "Sign out", glyph: LogOut, mirrorGlyph: true, run: () => setOpen("signOut", true) },
  ]
  return [
    { label: "Pages", rows: pages },
    { label: "Recent orders", rows: orders },
    { label: "Customers", rows: customers },
    { label: "Products", rows: products },
    { label: "Actions", rows: tools },
    { label: "Theme", rows: themes },
    { label: "Motion style", rows: motions },
  ].filter((group) => group.rows.length)
})

function run(value: string) {
  const row = groups.value.flatMap((group) => group.rows).find((entry) => entry.value === value)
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
      <DialogTitle class="sr-only">Search and commands</DialogTitle>
      <Command aria-label="Search and commands" :on-action="run" class="rounded-none bg-transparent shadow-none dark:shadow-none">
        <CommandSearch>
          <Search v-bind="icon" />
          <CommandInput aria-label="Search pages, orders and commands" placeholder="Search pages, orders and commands…" />
        </CommandSearch>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandList class="max-h-[min(400px,60vh)]">
          <CommandGroup v-for="group in groups" :key="group.label">
            <CommandGroupLabel>{{ group.label }}</CommandGroupLabel>
            <CommandItem v-for="row in group.rows" :key="row.value" :value="row.value" :label="row.label" :keywords="row.keywords" :shortcut="row.shortcut">
              <CommandItemIcon v-if="row.glyph"><component :is="row.glyph" v-bind="icon" :class="row.mirrorGlyph && 'rtl:-scale-x-100'" /></CommandItemIcon>
              <CommandItemText>{{ row.label }}</CommandItemText>
              <span v-if="row.detail" class="ms-auto shrink-0 ps-3 text-[12px] text-muted-foreground tabular-nums">{{ row.detail }}</span>
              <Check v-if="row.current" v-bind="icon" class="ms-auto shrink-0 text-muted-foreground" aria-label="Current" />
              <CommandShortcut v-if="row.shortcut" />
            </CommandItem>
          </CommandGroup>
        </CommandList>
        <CommandFooter class="hidden sm:flex">
          <span class="inline-flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
            to move
          </span>
          <span class="inline-flex items-center gap-1.5">
            <Kbd>↵</Kbd>
            to open
          </span>
          <span class="ms-auto inline-flex items-center gap-1.5">
            <Kbd>Esc</Kbd>
            to close
          </span>
        </CommandFooter>
      </Command>
    </DialogContent>
  </Dialog>
</template>
