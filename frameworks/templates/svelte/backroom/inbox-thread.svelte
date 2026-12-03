<script lang="ts">
  import { ArrowLeft, ArrowUp, Check, MoreHorizontal, RotateCcw } from "@lucide/svelte"
  import { Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle } from "$lib/components/keyframery/attachment"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Bubble, BubbleContent } from "$lib/components/keyframery/bubble"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Message, MessageAvatar, MessageContent, MessageFooter } from "$lib/components/keyframery/message"
  import { MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerViewport } from "$lib/components/keyframery/message-scroller"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import type { Conversation } from "./extras"
  import { savedReplies } from "./extras"
  import { ago, date, initials, time } from "./format"
  import { icon, InlineLink, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  let { conversation: c, keepView }: { conversation: Conversation; keepView: string } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let currentState = $derived(store.state)
  let draft = $state("")
  let who = $derived(currentState.customers.find((x) => x.id === c.customerId))
  let order = $derived(c.order ? currentState.orders.find((o) => o.number === c.order) : undefined)
  let theirOrders = $derived(currentState.orders.filter((o) => o.customerId === c.customerId))
  const member = (id: string) => currentState.team.find((m) => m.id === id)

  function send() {
    const text = draft.trim()
    if (!text) return
    actions.sendMessage(c.id, text)
    draft = ""
  }

  function insertReply(text: string) {
    draft = draft.trim() ? draft.trim() + "\n\n" + text : text
  }
</script>

<section aria-label={`Conversation with ${who?.name}`} class="flex min-h-0 min-w-0 flex-col">
  <header class="flex items-center gap-3 border-b border-border px-4 py-3">
    <Button variant="ghost" size="icon" aria-label="Back to conversations" class="md:hidden rtl:-scale-x-100">
      <ArrowLeft {...icon} />
      {#snippet render({ props, children, state })}
        <a {...props} {...linkProps(router, `/inbox${keepView}`)}>{@render children?.(state)}</a>
      {/snippet}
    </Button>
    <PersonAvatar person={who} size="md" />
    <div class="flex min-w-0 flex-1 flex-col gap-0.5">
      <span class="truncate text-[14px] font-semibold">{c.subject}</span>
      <span class="truncate text-[12px] text-muted-foreground">{who?.name}{who?.company ? `, ${who.company}` : ""} · by {c.channel}</span>
    </div>
    {#if c.status === "open"}
      <Button onclick={() => actions.setConversationStatus(c.id, "done")}>
        <Check {...icon} />
        <span class="max-sm:sr-only">Mark as done</span>
      </Button>
    {:else}
      <Button onclick={() => actions.setConversationStatus(c.id, "open")}>
        <RotateCcw {...icon} />
        <span class="max-sm:sr-only">Reopen</span>
      </Button>
    {/if}
    <Menu>
      <MenuTrigger>
        <MoreHorizontal {...icon} />
        {#snippet render({ props, children, state })}
          <Button {...props} variant="ghost" size="icon" aria-label="More">{@render children?.(state)}</Button>
        {/snippet}
      </MenuTrigger>
      <MenuContent align="end" class="w-52">
        {#if who}
          <MenuItem value="customer" onSelect={() => router.navigate(`/customers/${who.id}`)}>View customer</MenuItem>
        {/if}
        {#if order}
          <MenuItem value="order" onSelect={() => router.navigate(`/orders/${order.number}`)}>View order #{order.number}</MenuItem>
        {/if}
        {#if who}
          <MenuItem value="new-order" onSelect={() => router.navigate(`/orders/new?customer=${who.id}`)}>
            Create order for {who.name.split(" ")[0]}
          </MenuItem>
        {/if}
      </MenuContent>
    </Menu>
  </header>
  <MessageScroller stickToEnd class="min-h-0 flex-1">
    <MessageScrollerViewport aria-label="Messages">
      <MessageScrollerContent class="px-4 py-5">
        {#each c.messages as m, index (m.id)}
          {@const mine = m.from !== "customer"}
          {@const day = date(m.at)}
          {@const label = index === 0 || day !== date(c.messages[index - 1].at) ? day : null}
          {@const author = mine ? member(m.from) : who}
          <MessageScrollerItem value={m.id} follow={mine}>
            {#if label}
              <div class="mb-3 text-center text-[11.5px] font-medium text-muted-foreground">{label}</div>
            {/if}
            <Message align={mine ? "end" : "start"}>
              <MessageAvatar aria-hidden="true">
                {#if author?.avatar}
                  <img src={author.avatar} alt="" />
                {:else}
                  {initials(author?.name ?? "")}
                {/if}
              </MessageAvatar>
              <MessageContent>
                <Bubble variant={mine ? "default" : "muted"} align={mine ? "end" : "start"}>
                  <BubbleContent>{m.text}</BubbleContent>
                </Bubble>
                {#if m.photo}
                  <Attachment orientation="vertical" class="w-44">
                    <AttachmentMedia variant="image" class="aspect-[4/3]">
                      <img src={m.photo.src} alt="" />
                    </AttachmentMedia>
                    <AttachmentContent>
                      <AttachmentTitle>{m.photo.name}</AttachmentTitle>
                      <AttachmentDescription>{m.photo.size}</AttachmentDescription>
                    </AttachmentContent>
                  </Attachment>
                {/if}
                <MessageFooter>{mine ? `${author?.name.split(" ")[0] ?? "You"} · ` : ""} {time(m.at)}</MessageFooter>
              </MessageContent>
            </Message>
          </MessageScrollerItem>
        {/each}
      </MessageScrollerContent>
    </MessageScrollerViewport>
    <MessageScrollerButton />
  </MessageScroller>
  <form
    class="flex flex-col gap-2 border-t border-border p-3"
    onsubmit={(event) => {
      event.preventDefault()
      send()
    }}
  >
    <Textarea
      aria-label={`Reply to ${who?.name}`}
      placeholder={`Reply to ${who?.name.split(" ")[0]}`}
      rows={2}
      value={draft}
      onValueChange={(value) => draft = value}
      onkeydown={(event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
          event.preventDefault()
          send()
        }
      }}
      class="min-h-[64px] resize-none"
    />
    <div class="flex items-center justify-between gap-2">
      <Menu>
        <MenuTrigger>
          Saved replies
          {#snippet render({ props, children, state })}
            <Button {...props} variant="ghost" size="sm">{@render children?.(state)}</Button>
          {/snippet}
        </MenuTrigger>
        <MenuContent align="start" class="w-64">
          <MenuGroup>
            <MenuGroupLabel>Insert</MenuGroupLabel>
            {#each savedReplies as r (r.title)}
              <MenuItem value={r.title} onSelect={() => insertReply(r.text)}>{r.title}</MenuItem>
            {/each}
          </MenuGroup>
          <MenuSeparator />
          <MenuItem value="manage" onSelect={() => router.navigate("/help")} disabled={!router.exists("/help")}>How saved replies work</MenuItem>
        </MenuContent>
      </Menu>
      <span class="flex items-center gap-2">
        <span class="text-[11.5px] text-muted-foreground max-sm:hidden">Enter to send, Shift+Enter for a new line</span>
        <Button variant="primary" size="sm" type="submit" disabled={!draft.trim()}>
          <ArrowUp {...icon} />
          Send
        </Button>
      </span>
    </div>
  </form>
</section>
<!-- Who they are, beside the thread on wide screens. -->
<aside aria-label="About the customer" class="hidden min-h-0 flex-col gap-5 overflow-y-auto border-s border-border p-4 lg:flex">
  <div class="flex flex-col items-center gap-2 pt-2 text-center">
    <PersonAvatar person={who} size="lg" />
    <InlineLink to={`/customers/${c.customerId}`} class="ms-0">{who?.name}</InlineLink>
    <span class="text-[12px] text-muted-foreground">{who?.company ? `${who.company} · ` : ""}{who?.address.city}, {who?.address.country}</span>
    {#if who?.tags.length}
      <span class="flex flex-wrap justify-center gap-1">
        {#each who.tags as t (t)}
          <Badge variant="outline">{t}</Badge>
        {/each}
      </span>
    {:else}
      {null}
    {/if}
  </div>
  <div class="flex flex-col gap-2">
    <span class="text-[12px] font-medium text-muted-foreground">Recent orders</span>
    <ul class="flex flex-col gap-0.5">
      {#each theirOrders .sort((a, b) => b.number - a.number) .slice(0, 4) as o (o.number)}
        <li class="flex items-center justify-between gap-2 text-[12.5px]">
          <InlineLink to={`/orders/${o.number}`}>#{o.number}</InlineLink>
          <span class="text-muted-foreground tabular-nums">{ago(o.createdAt)}</span>
        </li>
      {/each}
    </ul>
  </div>
  {#if who?.note}
    <div class="flex flex-col gap-1.5">
      <span class="text-[12px] font-medium text-muted-foreground">Note</span>
      <p class="text-[12.5px] leading-relaxed">{who.note}</p>
    </div>
  {/if}
</aside>
