<script lang="ts">
  import { MessageSquare, Plus } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"

  import { canViewConversation } from "./chat-data"
  import ChatDirectory from "./chat-directory.svelte"
  import ChatNewDirectMessage from "./chat-new-direct-message.svelte"
  import ChatPanel from "./chat-panel.svelte"
  import type { Conversation } from "./data"
  import { ErrorPage } from "./errors"
  import { useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import { can, me, useStore } from "./store.svelte"

  let { id, kind }: { id?: string; kind?: "channel" | "dm" } = $props()
  const store = useStore()
  const t = useT()
  let query = $state("")
  let composing = $state(false)
  const memberId = $derived(me(store.state)?.id)
  const writable = $derived(can(store.state, "chat:write"))
  const visible = (row: Conversation) => canViewConversation(row, memberId)
  const channels = $derived(store.state.channels.filter(visible))
  const dms = $derived(store.state.directMessages.filter(visible))
  const active = $derived(id ? (kind === "dm" ? dms : channels).find((row) => row.id === id) : channels[0])
</script>

{#snippet newMessage()}
  <Button variant="primary" onclick={() => { composing = true }}>
    <Plus {...icon} />{t("New direct message")}
  </Button>
{/snippet}

{#if id && !active}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <header><PageHeader title={t("Chat")} actions={writable && !id ? newMessage : undefined} /></header>
    <div class="grid h-[calc(var(--fd-viewport-bottom,100dvh)-10rem-var(--fd-ask-dock,0px))] min-h-[430px] grid-cols-[minmax(0,1fr)] overflow-hidden rounded-2xl bg-card shadow-[0_0_0_1px_var(--border)] md:h-[calc(var(--fd-viewport-bottom,100dvh)-11rem-var(--fd-ask-dock,0px))] md:min-h-[520px] md:grid-cols-[minmax(190px,24%)_minmax(0,1fr)]">
      <ChatDirectory {channels} {dms} {active} explicit={!!id} {query} setQuery={(value) => { query = value }} />
      {#if active}
        {#key active.id}<ChatPanel conversation={active} explicit={!!id} />{/key}
      {:else}
        <Empty class="max-md:hidden">
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessageSquare {...icon} /></EmptyMedia>
            <EmptyTitle>{t("Choose a conversation")}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      {/if}
    </div>
    {#if composing && writable}<ChatNewDirectMessage onClose={() => { composing = false }} />{/if}
  </div>
{/if}
