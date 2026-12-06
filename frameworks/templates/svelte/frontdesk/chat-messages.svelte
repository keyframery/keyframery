<script lang="ts">
  import { MessageSquare } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerViewport } from "$lib/components/keyframery/message-scroller"
  import { cn } from "$lib/utils"

  import MessageRow, { replyCount } from "./chat-message-row.svelte"
  import type { ChatMessage, Conversation } from "./data"
  import { localeForLanguage } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { conversation, root, target, unread = 0, canPost }: {
    conversation: Conversation
    root?: ChatMessage
    target: string | null
    unread?: number
    canPost: boolean
  } = $props()

  const language = useLanguage()
  const t = useT()
  const store = useStore()
  const actor = $derived(me(store.state)?.id)
  let targetRef = $state<HTMLDivElement>()
  const messages = $derived(root
    ? [root, ...conversation.messages.filter((message) => message.replyToId === root.id)]
    : conversation.messages.filter((message) => !message.replyToId))
  const firstUnreadId = untrack(() => unread > 0 ? messages[Math.max(0, messages.length - unread)]?.id : undefined)
  const day = $derived(new Intl.DateTimeFormat(localeForLanguage(language()), { dateStyle: "medium", timeZone: "UTC" }))

  $effect(() => {
    if (!target || !targetRef) return
    const frame = requestAnimationFrame(() => targetRef?.scrollIntoView({ block: "nearest" }))
    return () => cancelAnimationFrame(frame)
  })
</script>

{#snippet divider(label: string, fresh = false)}
  <div class={cn("mb-1.5 flex items-center gap-3 text-[11.5px] font-medium", fresh ? "text-[var(--chart-1)]" : "text-muted-foreground")}>
    <span aria-hidden="true" class={cn("h-px flex-1", fresh ? "bg-[var(--chart-1)] opacity-25" : "bg-border")}></span>
    <span>{label}</span>
    <span aria-hidden="true" class={cn("h-px flex-1", fresh ? "bg-[var(--chart-1)] opacity-25" : "bg-border")}></span>
  </div>
{/snippet}

<MessageScroller stickToEnd={!root && !target} class="min-h-0 flex-1">
  <MessageScrollerViewport aria-label={t("Messages")}>
    <MessageScrollerContent class="justify-start gap-2.5 px-3 py-3 sm:px-4">
      {#each messages as message, index (message.id)}
        {@const newDay = message.at.slice(0, 10) !== messages[index - 1]?.at.slice(0, 10)}
        {@const replies = !root ? conversation.messages.filter((item) => item.replyToId === message.id) : []}
        <MessageScrollerItem value={message.id} follow={message.authorId === actor}>
          {#if !root && newDay}{@render divider(day.format(new Date(message.at)))}{/if}
          {#if message.id === firstUnreadId}{@render divider(t("New messages"), true)}{/if}
          {#if message.id === target}
            <div bind:this={targetRef} class="rounded-[10px] px-2 py-1.5 sm:py-2 bg-accent ring-1 ring-inset ring-border">
              <MessageRow {conversation} {message} {replies} {canPost} inThread={!!root} />
            </div>
          {:else}
            <div class="rounded-[10px] px-2 py-1.5 sm:py-2">
              <MessageRow {conversation} {message} {replies} {canPost} inThread={!!root} />
            </div>
          {/if}
          {#if root && index === 0 && messages.length > 1}{@render divider(replyCount(t, language(), messages.length - 1))}{/if}
        </MessageScrollerItem>
      {:else}
        <Empty class="min-h-48">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquare {...icon} /></EmptyMedia>
            <EmptyTitle>{t("No messages yet")}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      {/each}
    </MessageScrollerContent>
  </MessageScrollerViewport>
  <MessageScrollerButton class="rtl:-translate-x-1/2">{t("Jump to latest")}</MessageScrollerButton>
</MessageScroller>
