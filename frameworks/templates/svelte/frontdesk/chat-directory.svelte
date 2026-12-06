<script module lang="ts">
  import { isChannel } from "./chat-data"
  import type { Conversation, Member } from "./data"

  export function conversationName(conversation: Conversation, team: Member[], memberId?: string) {
    if (isChannel(conversation)) return conversation.name
    return team.find((person) => person.id !== memberId && conversation.memberIds.includes(person.id))?.name ?? conversation.name
  }
</script>

<script lang="ts">
  import { MessageSquare, Search } from "@lucide/svelte"

  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { InputGroup, InputGroupAddon, InputGroupInput } from "$lib/components/keyframery/input-group"
  import { Item } from "$lib/components/keyframery/item"
  import { cn } from "$lib/utils"

  import { conversationPath } from "./chat-data"
  import ConversationMark from "./chat-conversation-mark.svelte"
  import { count } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { channels, dms, active, explicit, query, setQuery }: {
    channels: Conversation[]
    dms: Conversation[]
    active?: Conversation
    explicit: boolean
    query: string
    setQuery: (value: string) => void
  } = $props()
  const language = useLanguage()
  const t = useT()
  const router = useRouter()
  const store = useStore()
  const memberId = $derived(me(store.state)?.id)
  const queryKey = $derived(query.trim().toLocaleLowerCase(language()))
  const rows = $derived([...channels, ...dms])
  const matches = (value: string) => value.toLocaleLowerCase(language()).includes(queryKey)
  const conversationHits = $derived(queryKey ? rows.filter((row) =>
    matches(conversationName(row, store.state.team, memberId)) || (isChannel(row) && matches("#" + row.name + " " + row.description))) : [])
  const messageHits = $derived(queryKey ? rows.flatMap((row) => row.messages.flatMap((message) => {
    if (![message.body, ...message.attachments.map((file) => file.name)].some(matches)) return []
    const params = new URLSearchParams({ message: message.id })
    if (message.replyToId) params.set("thread", message.replyToId)
    return [{ row, message, to: conversationPath(row) + "?" + params }]
  })).sort((a, b) => b.message.at.localeCompare(a.message.at)) : [])
</script>

{#snippet group(title: "Channels" | "Direct messages" | "Conversations", list: Conversation[])}
  {#if list.length}
    <div>
      <h2 class="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{t(title)}</h2>
      <ul class="flex flex-col gap-0.5">
        {#each list as row (row.id)}
          {@const selected = row.id === active?.id}
          {@const link = linkProps(router, conversationPath(row))}
          <li>
            <Item size="sm" class={cn(
              "min-h-9 rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-1.5",
              selected && (explicit ? "[--item-face:var(--accent)]" : "md:[--item-face:var(--accent)]"),
            )} aria-current={selected && explicit ? "page" : undefined} onclick={link.onclick}>
              {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
              <ConversationMark conversation={row} />
              <span class={cn("min-w-0 flex-1 truncate text-[13px]", row.unread ? "font-semibold" : "font-medium")}>
                <bdi>{conversationName(row, store.state.team, memberId)}</bdi>
              </span>
              {#if row.unread > 0}
                <span class="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10.5px] font-semibold text-primary-foreground tabular-nums">
                  <span class="sr-only">{t("Unread messages")} </span>
                  {count(row.unread, language())}
                </span>
              {/if}
            </Item>
          </li>
        {/each}
      </ul>
    </div>
  {/if}
{/snippet}

<nav aria-label={t("Conversations")} class={cn("flex min-h-0 min-w-0 flex-col border-border md:border-e", explicit && "max-md:hidden")}>
  <div class="border-b border-border p-3">
    <InputGroup class="w-full">
      <InputGroupAddon><Search {...icon} /></InputGroupAddon>
      <InputGroupInput type="search" value={query} onValueChange={setQuery} aria-label={t("Search chat")} placeholder={t("Search chat")} dir="auto" />
    </InputGroup>
  </div>
  <div class="min-h-0 flex-1 space-y-4 overflow-y-auto p-2">
    {#if queryKey}
      {@render group("Conversations", conversationHits)}
      {#if messageHits.length}
        <div>
          <h2 class="px-2.5 pt-2 pb-1.5 text-[11.5px] font-semibold text-muted-foreground">{t("Messages")}</h2>
          <ul class="flex flex-col gap-0.5">
            {#each messageHits as { row, message, to } (message.id)}
              {@const link = linkProps(router, to)}
              <li>
                <Item size="sm" class="rounded-[9px] text-start! data-[size=sm]:gap-2.5 data-[size=sm]:px-2.5 data-[size=sm]:py-2" onclick={link.onclick}>
                  {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
                  <MessageSquare {...icon} class="shrink-0 text-muted-foreground" />
                  <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span class="truncate text-[12.5px] font-semibold"><bdi>{isChannel(row) ? "#" : ""}{conversationName(row, store.state.team, memberId)}</bdi></span>
                    <span class="truncate text-[12px] text-muted-foreground"><bdi>{[message.body, ...message.attachments.map((file) => file.name)].filter(Boolean).join(" · ")}</bdi></span>
                  </span>
                </Item>
              </li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if !conversationHits.length && !messageHits.length}
        <Empty class="px-3 py-8">
          <EmptyHeader>
            <EmptyTitle>{t("No matches")}</EmptyTitle>
            <EmptyDescription>{t("Try a name, channel, or word from a message.")}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      {/if}
    {:else}
      {@render group("Channels", channels)}
      {@render group("Direct messages", dms)}
    {/if}
  </div>
</nav>
