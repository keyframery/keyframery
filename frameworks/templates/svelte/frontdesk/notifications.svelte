<script lang="ts">
  import { Bell, BellOff } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"
  import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "$lib/components/keyframery/popover"
  import { ScrollArea, ScrollAreaContent, ScrollAreaScrollbar, ScrollAreaThumb, ScrollAreaViewport } from "$lib/components/keyframery/scroll-area"
  import { cn } from "$lib/utils"

  import { ago, count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { KIND_ICON } from "./notifications"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let open = $state(false)
  let list = $derived(store.state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at)))
  let ids = $derived(list.filter((n) => !n.read).map((n) => n.id))
  let unread = $derived(ids.length)
  let unreadLabel = $derived(t("{count} unread").replace("{count}", count(unread, language())))
</script>

<Popover {open} onOpenChange={(next) => { open = next }}>
  <PopoverTrigger aria-label={unread ? `${t("Notifications")} · ${unreadLabel}` : t("Notifications")}>
    <Bell {...icon} />
    {#if unread > 0}
      <span role="img" aria-label={t("Unread")} class="absolute top-1.5 end-1.5 size-2 rounded-full bg-[var(--chart-1)] shadow-[0_0_0_2px_var(--background)]"></span>
    {/if}
    {#snippet render({ props, children, state })}
      <Button {...props} variant="ghost" size="icon" class={cn(typeof props.class === "string" ? props.class : undefined, "relative")}>{@render children?.(state)}</Button>
    {/snippet}
  </PopoverTrigger>
  <PopoverContent align="end" class="flex w-[min(380px,calc(100vw-16px))] flex-col p-0 [--popover-padding:0]">
    <div class="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
      <PopoverTitle class="text-[14px] font-semibold">
        {t("Notifications")}
        {#if unread > 0}<span class="ms-2 text-[12px] font-medium text-muted-foreground tabular-nums">{count(unread, language())}</span>{/if}
      </PopoverTitle>
      <Button size="sm" variant="ghost" disabled={!unread} onclick={() => store.actions.markNotificationsRead(ids)} class="-me-1.5">
        {t("Mark all read")}
      </Button>
    </div>
    {#if list.length === 0}
      <Empty class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff {...icon} /></EmptyMedia>
          <EmptyTitle>{t("You're all caught up")}</EmptyTitle>
          <EmptyDescription>{t("Deal updates, tickets and team activity appear here.")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    {:else}
      <ScrollArea class="flex min-h-0 flex-col overflow-hidden [--scroll-area-fade:8px] [--notification-rows:6] [@media(max-height:660px)]:[--notification-rows:5] [@media(max-height:530px)]:[--notification-rows:4] [@media(max-height:440px)]:[--notification-rows:3]">
        <ScrollAreaViewport class="h-auto min-h-0 flex-auto max-h-[calc(var(--notification-rows)*4rem+0.375rem)] snap-y snap-proximity scroll-pt-1.5">
          <ScrollAreaContent>
            <ul class="flex flex-col px-1.5 pt-1.5" aria-label={t("Notifications")}>
              {#each list as n (n.id)}
                {@const Glyph = KIND_ICON[n.kind]}
                {#snippet row()}
                  <ItemMedia variant="icon" class="size-8 rounded-[9px]"><Glyph {...icon} /></ItemMedia>
                  <ItemContent class="gap-0.5">
                    <ItemTitle class="flex w-full items-baseline gap-2 text-[13px]">
                      <span class="min-w-0 flex-1 truncate">{n.title}</span>
                      <span class="shrink-0 text-[11px] font-normal text-muted-foreground tabular-nums">{ago(n.at, language())}</span>
                    </ItemTitle>
                    <ItemDescription class="line-clamp-2 text-[12px] leading-tight">{n.body}</ItemDescription>
                  </ItemContent>
                  {#if !n.read}<span role="img" aria-label={t("Unread")} class="mt-1.5 size-2 shrink-0 self-start rounded-full bg-[var(--chart-1)]"></span>{/if}
                {/snippet}
                <li class="h-16 snap-start [&>[data-slot=item]]:h-full [&>[data-slot=item]]:flex-nowrap [&>[data-slot=item]]:py-2!">
                  {#if n.to && router.isReady(n.to)}
                    {@const link = linkProps(router, n.to, () => {
                      if (!n.read) store.actions.markNotificationsRead([n.id])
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
      <div class="shrink-0 border-t border-border p-1.5">
        <LinkButton variant="ghost" size="sm" class="w-full" link={linkProps(router, "/notifications", () => { open = false })}>
          {t("See all notifications")}
        </LinkButton>
      </div>
    {/if}
  </PopoverContent>
</Popover>
