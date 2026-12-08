<script lang="ts">
  /* The command menu (⌘K): every page, recent orders, customers and products by name, theme and
     motion style, and the admin's actions. A row only shows when what it opens exists. */

  import {
    ArrowRight,
    Bell,
    Check,
    CircleAlert,
    Download,
    Keyboard,
    LogOut,
    type LucideIcon,
    Monitor,
    Moon,
    Package,
    PanelLeft,
    Search,
    ShoppingBag,
    SlidersHorizontal,
    Sun,
    UserRound,
    Waves,
  } from "@lucide/svelte"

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
  import { type MotionStyleValue, usePreference } from "$lib/components/keyframery/motion-style"

  import { backroomMotion } from "./appearance-effects.svelte"
  import { downloadOrdersCsv } from "./export"
  import { money } from "./format"
  import { icon } from "./kit"
  import { nav } from "./routes"
  import { useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { customerOf, toaster, useStore } from "./store.svelte"

  type Row = { value: string; label: string; keywords?: string[]; icon?: LucideIcon; iconClass?: string; shortcut?: string; current?: boolean; detail?: string; run: () => void }
  type Group = { label: string; rows: Row[] }

  let { onToggleSidebar }: { onToggleSidebar: () => void } = $props()
  const shell = useShellState()
  const router = useRouter()
  const store = useStore()
  const preference = usePreference(backroomMotion)

  let groups: Group[] = $derived.by(() => {
    const { state, actions } = store
    const motion = preference.current.value
    const go = (to: string) => () => router.navigate(to)
    const pages: Row[] = []
    for (const group of nav)
      for (const item of group.items) {
        if (!router.exists(item.to)) continue
        pages.push({ value: `page:${item.to}`, label: item.label, keywords: item.keywords, icon: item.icon, run: go(item.to) })
        for (const child of item.children ?? [])
          if (child.to !== item.to && router.exists(child.to))
            pages.push({ value: `page:${child.to}`, label: `${item.label} › ${child.label}`, icon: item.icon, run: go(child.to) })
      }
    if (router.exists("/")) pages.splice(1, 0, { value: "page:/?tab=analytics", label: "Dashboard › Analytics", keywords: ["sessions", "traffic", "conversion"], icon: ArrowRight, iconClass: "rtl:-scale-x-100", run: go("/?tab=analytics") })
    pages.push({ value: "page:errors", label: "Error pages › Not found", keywords: ["404", "error"], icon: CircleAlert, run: go("/errors/404") })

    const recent = [...state.orders].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)
    const orders: Row[] = recent
      .filter((o) => router.exists(`/orders/${o.number}`))
      .map((o) => ({ value: `order:${o.number}`, label: `#${o.number} · ${customerOf(state, o.customerId)?.name ?? ""}`, detail: money(o.total), keywords: [String(o.number)], icon: ShoppingBag, run: go(`/orders/${o.number}`) }))
    const customers: Row[] = state.customers
      .filter((c) => router.exists(`/customers/${c.id}`))
      .map((c) => ({ value: `customer:${c.id}`, label: c.company ? `${c.name} · ${c.company}` : c.name, keywords: [c.email], icon: UserRound, run: go(`/customers/${c.id}`) }))
    const products: Row[] = state.products
      .filter((p) => router.exists(`/products/${p.id}`))
      .map((p) => ({ value: `product:${p.id}`, label: p.name, keywords: [p.collection], icon: Package, run: go(`/products/${p.id}`) }))

    const theme = state.appearance.theme
    const themes: Row[] = (
      [
        ["light", "Light theme", Sun],
        ["dark", "Dark theme", Moon],
        ["system", "System theme", Monitor],
      ] as const
    ).map(([value, label, glyph]) => ({ value: `theme:${value}`, label, keywords: ["appearance", "mode"], icon: glyph, current: theme === value, run: () => actions.setAppearance({ theme: value }) }))
    const motions: Row[] = (["subtle", "calm", "springy", "snappy", "playful"] as MotionStyleValue[]).map((value) => ({
      value: `motion:${value}`,
      label: `${value[0].toUpperCase()}${value.slice(1)} motion`,
      keywords: ["motion style", "animation"],
      icon: Waves,
      current: motion === value,
      run: () => backroomMotion.set(value),
    }))
    const tools: Row[] = [
      { value: "do:sidebar", label: "Toggle the sidebar", icon: PanelLeft, iconClass: "rtl:-scale-x-100", shortcut: "mod+b", run: () => onToggleSidebar() },
      { value: "do:appearance", label: "Appearance settings", keywords: ["theme", "density", "direction", "rtl"], icon: SlidersHorizontal, run: () => shell.setOpen("appearance", true) },
      {
        value: "do:export",
        label: `Export the last ${state.period} days of orders`,
        keywords: ["csv", "download"],
        icon: Download,
        run: () => {
          const { rows, name } = downloadOrdersCsv(state, state.period)
          toaster.success(`Exported ${rows} orders`, { description: name })
        },
      },
      { value: "do:read", label: "Mark all notifications as read", icon: Bell, run: () => actions.markNotificationsRead("all") },
      { value: "do:shortcuts", label: "Keyboard shortcuts", icon: Keyboard, shortcut: "shift+?", run: () => shell.setOpen("shortcuts", true) },
      { value: "do:signout", label: "Sign out", icon: LogOut, iconClass: "rtl:-scale-x-100", run: () => shell.setOpen("signOut", true) },
    ]
    return [
      { label: "Pages", rows: pages },
      { label: "Recent orders", rows: orders },
      { label: "Customers", rows: customers },
      { label: "Products", rows: products },
      { label: "Actions", rows: tools },
      { label: "Theme", rows: themes },
      { label: "Motion style", rows: motions },
    ].filter((g) => g.rows.length)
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
    <DialogTitle class="sr-only">Search and commands</DialogTitle>
    <Command aria-label="Search and commands" onAction={run} class="rounded-none bg-transparent shadow-none dark:shadow-none">
      <CommandSearch>
        <Search {...icon} />
        <CommandInput aria-label="Search pages, orders and commands" placeholder="Search pages, orders and commands…" />
      </CommandSearch>
      <CommandEmpty>No results found.</CommandEmpty>
      <CommandList class="max-h-[min(400px,60vh)]">
        {#each groups as group (group.label)}
          <CommandGroup>
            <CommandGroupLabel>{group.label}</CommandGroupLabel>
            {#each group.rows as row (row.value)}
              {@const Glyph = row.icon}
              <CommandItem value={row.value} label={row.label} keywords={row.keywords} shortcut={row.shortcut}>
                {#if Glyph}<CommandItemIcon><Glyph {...icon} class={row.iconClass} /></CommandItemIcon>{/if}
                <CommandItemText>{row.label}</CommandItemText>
                {#if row.detail}<span class="ms-auto shrink-0 ps-3 text-[12px] text-muted-foreground tabular-nums">{row.detail}</span>{/if}
                {#if row.current}<Check {...icon} class="ms-auto shrink-0 text-muted-foreground" aria-label="Current" />{/if}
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
