<script lang="ts">
  import { MessageSquareText, PenSquare } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"
  import { Item } from "$lib/components/keyframery/item"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { cn } from "$lib/utils"
  import type { Conversation } from "./extras"
  import { ago } from "./format"
  import { icon, PersonAvatar } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import Thread from "./inbox-thread.svelte"
  import NewMessageDialog from "./inbox-new-message-dialog.svelte"

  let { id }: { id: string | null } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  let currentState = $derived(store.state)
  let query = $state("")
  let composing = $state(false)
  let view = $derived(router.query.get("view") === "done" ? "done" : "open")

  const customerOf = (c: Conversation) => currentState.customers.find((x) => x.id === c.customerId)
  let list = $derived(currentState.conversations
    .filter((c) => c.status === view)
    .filter((c) => {
      const q = query.trim().toLowerCase()
      if (!q) return true
      const who = customerOf(c)
      return [who?.name, who?.company, c.subject, ...c.messages.map((m) => m.text)].some((t) => t?.toLowerCase().includes(q))
    })
    .sort((a, b) => b.messages[b.messages.length - 1].at.localeCompare(a.messages[a.messages.length - 1].at)))
  let current = $derived(id ? currentState.conversations.find((c) => c.id === id) : undefined)

  $effect(() => {
    if (current?.unread) actions.readConversation(current.id)
  })

  let keepView = $derived(view === "done" ? "?view=done" : "")
  let counts = $derived({
    open: currentState.conversations.filter((c) => c.status === "open").length,
    done: currentState.conversations.filter((c) => c.status === "done").length,
  })
</script>

<div class="flex flex-col gap-4">
  <div class={cn("flex flex-wrap items-end justify-between gap-4", id && "max-md:hidden")}>
    <div class="flex flex-col gap-1.5">
      <!-- svelte-ignore a11y_no_noninteractive_tabindex (the router focuses this heading after navigation) -->
      <h1 data-page-heading tabindex={-1} class="text-[24px] leading-tight font-semibold tracking-tight outline-none">Inbox</h1>
      <p class="text-[13px] text-muted-foreground">Questions from customers and stockists, by email and chat.</p>
    </div>
    <Button variant="primary" onclick={() => composing = true}>
      <PenSquare {...icon} />
      New message
    </Button>
  </div>
  <!-- On a phone the one column is as wide as the screen: left to itself a grid track grows to its
  widest row, which pushed the menu and Send off the edge. -->
  <div class="grid h-[calc(100svh-12.5rem)] min-h-[540px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-[16px] bg-card shadow-[0_0_0_1px_var(--border)] md:grid-cols-[300px_minmax(0,1fr)] lg:grid-cols-[320px_minmax(0,1fr)_280px] max-md:h-[calc(100svh-6.5rem)]">
    <!-- The list -->
    <section aria-label="Conversations" class={cn("flex min-h-0 min-w-0 flex-col border-border md:border-e", id && "max-md:hidden")}>
      <div class="flex flex-col gap-2.5 border-b border-border p-3">
        <Input aria-label="Search conversations" placeholder="Search" value={query} onValueChange={(value) => query = value} />
        <SegmentedControl
          aria-label="Show"
          value={view}
          onValueChange={(v) => v && router.navigate(`/inbox${id ? `/${id}` : ""}${v === "done" ? "?view=done" : ""}`, { replace: true })}
          class="flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
        >
          <SegmentedControlItem value="open">Open · {counts.open}</SegmentedControlItem>
          <SegmentedControlItem value="done">Done · {counts.done}</SegmentedControlItem>
        </SegmentedControl>
      </div>
      <ul class="min-h-0 flex-1 overflow-y-auto p-1.5">
        {#each list as c (c.id)}
          {@const who = customerOf(c)}
          {@const last = c.messages[c.messages.length - 1]}
          {@const active = c.id === id}
          <li>
            <Item
              size="sm"
              aria-current={active ? "page" : undefined}
              class={cn("items-start gap-3 rounded-[10px] px-2.5 py-2.5", active ? "bg-accent" : "hover:bg-foreground/[0.04]")}
            >
              <PersonAvatar person={who} size="md" />
              <span class="flex min-w-0 flex-1 flex-col gap-1">
                <span class="flex items-center gap-2">
                  <span class={cn("min-w-0 flex-1 truncate text-[13px]", c.unread ? "font-semibold" : "font-medium")}>
                    {who?.company ?? who?.name}
                  </span>
                  <span class="shrink-0 text-[11.5px] text-muted-foreground tabular-nums">{ago(last.at)}</span>
                </span>
                <span class="truncate text-[12.5px]">{c.subject}</span>
                <span class="flex items-center gap-2">
                  <span class="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">{last.from === "customer" ? "" : "You: "} {last.text}</span>
                  {#if c.unread > 0}
                    <span class="grid h-[18px] min-w-[18px] shrink-0 place-items-center rounded-full bg-primary px-1 text-[10.5px] font-semibold text-primary-foreground tabular-nums">
                      <span class="sr-only">Unread:</span>
                      {c.unread}
                    </span>
                  {/if}
                </span>
              </span>
              {#snippet render({ props, children, state })}
                <a {...props} {...linkProps(router, `/inbox/${c.id}${keepView}`)}>{@render children?.(state)}</a>
              {/snippet}
            </Item>
          </li>
        {/each}
        {#if !list.length}
          <Empty class="py-10">
            <EmptyHeader>
              <EmptyTitle>{query ? "Nothing matches" : view === "done" ? "Nothing done yet" : "All caught up"}</EmptyTitle>
              <EmptyDescription>
                {query ? "Try a name, a shop or a word from the message." : "New questions from customers land here."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        {/if}
      </ul>
    </section>
    <!-- The thread -->
    {#if current}
      {#key current.id}
        <Thread conversation={current} {keepView} />
      {/key}
    {:else}
      <div class="grid place-items-center max-md:hidden lg:col-span-2">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <MessageSquareText {...icon} />
            </EmptyMedia>
            <EmptyTitle>Choose a conversation</EmptyTitle>
            <EmptyDescription>Or start a new one with a customer.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    {/if}
  </div>
  <NewMessageDialog open={composing} onClose={() => composing = false} />
</div>
