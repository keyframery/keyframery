<script lang="ts">
  /* The bell in the header, with the newest notifications first. */
  import { Bell, BellOff } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"
  import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "$lib/components/keyframery/popover"
  import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "$lib/components/keyframery/scroll-area"
  import { cn } from "$lib/utils"

  import { ago } from "./format"
  import { icon } from "./kit"
  import { KIND_ICON } from "./notifications"
  import { linkProps, useRouter } from "./router.svelte"
  import { unreadCount, useStore } from "./store.svelte"

  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let open = $state(false)
  const unread = $derived(unreadCount(store.state))
  const list = $derived([...store.state.notifications].sort((a, b) => b.at.localeCompare(a.at)))
  const allHref = $derived(linkProps(router, "/notifications", () => { open = false }))
</script>

<Popover {open} onOpenChange={(next) => { open = next }}>
  <PopoverTrigger aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
    <Bell {...icon} />
    {#if unread > 0}
      <span aria-hidden="true" class="absolute top-1.5 end-1.5 size-2 rounded-full bg-[var(--chart-1)] shadow-[0_0_0_2px_var(--background)]"></span>
    {/if}
    {#snippet render({ props, children, state })}
      {@const triggerClass = typeof props.class === "string" ? props.class : undefined}
      <Button {...props} variant="ghost" size="icon" class={cn(triggerClass, "relative")}>{@render children?.(state)}</Button>
    {/snippet}
  </PopoverTrigger>
  <PopoverContent align="end" class="w-[min(380px,calc(100vw-16px))] p-0 [--popover-padding:0]">
    <div class="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
      <PopoverTitle class="text-[14px] font-semibold">
        Notifications
        {#if unread > 0}<span class="ms-2 text-[12px] font-medium text-muted-foreground tabular-nums">{unread} new</span>{/if}
      </PopoverTitle>
      <Button size="sm" variant="ghost" disabled={!unread} onclick={() => actions.markNotificationsRead("all")} class="-me-1.5">
        Mark all read
      </Button>
    </div>
    {#if list.length === 0}
      <Empty class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff {...icon} /></EmptyMedia>
          <EmptyTitle>You're all caught up</EmptyTitle>
          <EmptyDescription>New orders, low stock and payouts show up here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    {:else}
      <ScrollArea class="max-h-[min(420px,60vh)]">
        <ScrollAreaViewport class="max-h-[min(420px,60vh)]">
          <ScrollAreaContent>
            <ul class="flex flex-col p-1.5" aria-label="Notifications">
              {#each list as n (n.id)}
                {@const Glyph = KIND_ICON[n.kind]}
                {#snippet row()}
                  <ItemMedia variant="icon" class="size-8 rounded-[9px]"><Glyph {...icon} /></ItemMedia>
                  <ItemContent class="gap-0.5">
                    <ItemTitle class="flex w-full items-baseline gap-2 text-[13px]">
                      <span class="min-w-0 flex-1 truncate">{n.title}</span>
                      <span class="shrink-0 text-[11px] font-normal text-muted-foreground tabular-nums">{ago(n.at)}</span>
                    </ItemTitle>
                    <ItemDescription class="line-clamp-2 text-[12px] leading-[1.45]">{n.body}</ItemDescription>
                  </ItemContent>
                  {#if !n.read}<span aria-label="Unread" class="mt-1.5 size-2 shrink-0 self-start rounded-full bg-[var(--chart-1)]"></span>{/if}
                {/snippet}
                <li>
                  {#if n.to && router.exists(n.to)}
                    {@const link = linkProps(router, n.to, () => {
                      actions.markNotificationsRead([n.id])
                      open = false
                    })}
                    <Item size="sm" class="rounded-[10px] px-2.5 hover:bg-foreground/[0.04]" onclick={link.onclick}>
                      {#snippet render({ props })}
                        <a {...props} href={link.href}>{@render row()}</a>
                      {/snippet}
                    </Item>
                  {:else}
                    <Item size="sm" class="rounded-[10px] px-2.5" data-unread={n.read ? undefined : ""}>{@render row()}</Item>
                  {/if}
                </li>
              {/each}
            </ul>
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar><ScrollAreaThumb /></ScrollAreaScrollbar>
      </ScrollArea>
    {/if}
    {#if router.exists("/notifications")}
      <div class="border-t border-border p-1.5">
        <Button variant="ghost" size="sm" class="w-full" onclick={allHref.onclick}>
          See all notifications
          {#snippet render({ props, children, state })}
            <a {...props} href={allHref.href}>{@render children?.(state)}</a>
          {/snippet}
        </Button>
      </div>
    {/if}
  </PopoverContent>
</Popover>
