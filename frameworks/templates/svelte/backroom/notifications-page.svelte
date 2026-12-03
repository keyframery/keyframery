<script lang="ts">
  import { Check } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card } from "$lib/components/keyframery/card"
  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { cn } from "$lib/utils"

  import type { Notification } from "./data"
  import { date, time } from "./format"
  import { icon, pageStack, PageHeader } from "./kit"
  import { KIND_ICON } from "./notifications"
  import { linkProps, useRouter } from "./router.svelte"
  import { unreadCount, useStore } from "./store.svelte"

  const store = useStore()
  const { actions: storeActions } = store
  const router = useRouter()
  const show = $derived(router.query.get("show") === "unread" ? "unread" : "all")
  const unread = $derived(unreadCount(store.state))
  const groups = $derived.by(() => {
    const list = store.state.notifications.filter((n) => show === "all" || !n.read).sort((a, b) => b.at.localeCompare(a.at))
    const groups: { label: string; items: Notification[] }[] = []
    for (const n of list) {
      const d = Math.floor((Date.now() - Date.parse(n.at)) / 86_400_000)
      const label = d < 1 ? "Today" : d < 2 ? "Yesterday" : date(n.at)
      const last = groups[groups.length - 1]
      if (last?.label === label) last.items.push(n)
      else groups.push({ label, items: [n] })
    }
    return groups
  })
</script>

<div class={pageStack}>
  <PageHeader title="Notifications" description={unread ? `${unread} unread` : "All read"}>
    {#snippet actions()}
      <SegmentedControl aria-label="Show" value={show} onValueChange={(v) => { if (v) router.setQuery({ show: v === "unread" ? "unread" : null }, { replace: true }) }}>
        <SegmentedControlItem value="all">All</SegmentedControlItem>
        <SegmentedControlItem value="unread">Unread</SegmentedControlItem>
      </SegmentedControl>
      <Button disabled={!unread} onclick={() => storeActions.markNotificationsRead("all")}>
        <Check {...icon} />
        Mark all read
      </Button>
    {/snippet}
  </PageHeader>
  {#if groups.length}
    {#each groups as group (group.label)}
      <section aria-label={group.label} class="flex flex-col gap-2">
        <h2 class="px-1 text-[12px] font-medium text-muted-foreground">{group.label}</h2>
        <Card class="py-1.5">
          <ul class="flex flex-col px-1.5">
            {#each group.items as n (n.id)}
              {@const Glyph = KIND_ICON[n.kind]}
              {#snippet content()}
                <ItemMedia variant="icon" class="size-9 rounded-[10px]"><Glyph {...icon} /></ItemMedia>
                <ItemContent class="gap-0.5">
                  <ItemTitle class={cn("text-[13.5px]", n.read ? "font-medium" : "font-semibold")}>{n.title}</ItemTitle>
                  <ItemDescription class="text-[12.5px]">{n.body}</ItemDescription>
                </ItemContent>
                <span class="flex shrink-0 items-center gap-2 self-start pt-0.5 text-[12px] text-muted-foreground tabular-nums">
                  {time(n.at)}
                  <span aria-label={n.read ? undefined : "Unread"} class={cn("size-2 rounded-full", n.read ? "bg-transparent" : "bg-[var(--chart-1)]")}></span>
                </span>
              {/snippet}
              <li>
                {#if n.to && router.exists(n.to)}
                  {@const link = linkProps(router, n.to, () => storeActions.markNotificationsRead([n.id]))}
                  <Item size="sm" class="rounded-[10px] px-2.5 py-2.5 hover:bg-foreground/[0.04]" onclick={link.onclick}>
                    {#snippet render({ props })}
                      <a {...props} href={link.href}>{@render content()}</a>
                    {/snippet}
                  </Item>
                {:else}
                  <Item size="sm" class="rounded-[10px] px-2.5 py-2.5">{@render content()}</Item>
                {/if}
              </li>
            {/each}
          </ul>
        </Card>
      </section>
    {/each}
  {:else}
    <Empty class="py-16">
      <EmptyHeader>
        <EmptyTitle>Nothing unread</EmptyTitle>
        <EmptyDescription>New orders, low stock and payouts show up here.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  {/if}
</div>
