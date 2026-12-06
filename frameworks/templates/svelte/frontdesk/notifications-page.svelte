<script lang="ts">
  import { BellOff } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Item, ItemContent, ItemDescription, ItemMedia, ItemTitle } from "$lib/components/keyframery/item"

  import { ago } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import { KIND_ICON } from "./notifications"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let list = $derived(store.state.notifications.filter((n) => !n.to || router.canOpen(n.to)).sort((a, b) => b.at.localeCompare(a.at)))
  let ids = $derived(list.filter((n) => !n.read).map((n) => n.id))
</script>

<section class={pageStack}>
  <PageHeader title={t("Notifications")} description={t("Updates from your workspace.")}>
    {#snippet actions()}
      <Button disabled={!ids.length} onclick={() => store.actions.markNotificationsRead(ids)}>{t("Mark all read")}</Button>
    {/snippet}
  </PageHeader>
  <div class="divide-y divide-border overflow-hidden rounded-[14px] border border-border">
    {#each list as n (n.id)}
      {@const Glyph = KIND_ICON[n.kind]}
      {#snippet row()}
        <ItemMedia variant="icon"><Glyph {...icon} /></ItemMedia>
        <ItemContent class="min-w-0">
          <ItemTitle class="text-[13px]">{n.title}</ItemTitle>
          <ItemDescription class="text-[12px]">{n.body}</ItemDescription>
        </ItemContent>
        <span class="text-xs text-muted-foreground">{ago(n.at, language())}</span>
        {#if !n.read}<span role="img" aria-label={t("Unread")} class="size-2 shrink-0 rounded-full bg-[var(--chart-1)]"></span>{/if}
      {/snippet}
      {#if n.to && router.isReady(n.to)}
        {@const link = linkProps(router, n.to, () => store.actions.markNotificationsRead([n.id]))}
        <Item id={n.id} class="rounded-none px-4 hover:bg-muted/50" onclick={link.onclick}>
          {#snippet render({ props })}
            <a {...props} href={link.href}>{@render row()}</a>
          {/snippet}
        </Item>
      {:else}
        <Item id={n.id} class="rounded-none px-4 hover:bg-muted/50">{@render row()}</Item>
      {/if}
    {/each}
    {#if !list.length}
      <Empty class="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BellOff {...icon} /></EmptyMedia>
          <EmptyTitle>{t("You're all caught up")}</EmptyTitle>
          <EmptyDescription>{t("Deal updates, tickets and team activity appear here.")}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    {/if}
  </div>
</section>
