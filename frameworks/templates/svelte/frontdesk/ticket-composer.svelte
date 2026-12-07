<script lang="ts">
  import { ArrowUp, X } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Ticket } from "./data"
  import { icon } from "./kit"
  import { usePeopleT } from "./people-strings"
  import { useStore } from "./store.svelte"
  import { statusLabels } from "./tickets-kit.svelte"

  let { ticket }: { ticket: Ticket } = $props()
  const store = useStore()
  const t = usePeopleT()
  let mode = $state<"reply" | "note">("reply")
  let drafts = $state({ reply: "", note: "" })
  let macroStatus = $state<Ticket["status"] | null>(null)
  const draft = $derived(drafts[mode])
  const internal = $derived(mode === "note")
  const status = $derived(!internal && macroStatus && macroStatus !== ticket.status ? macroStatus : null)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const message = draft.trim()
    if (!message) return
    store.actions.replyToTicket(ticket.id, message, { internal, status: status ?? undefined })
    drafts[mode] = ""
    if (!internal) macroStatus = null
  }
</script>

<form class="space-y-3 border-t border-border p-[var(--card-padding,1.25rem)]" onsubmit={submit}>
  <SegmentedControl aria-label={t("Message type")} value={mode} onValueChange={(value) => {
    if (value === "reply" || value === "note") mode = value
  }}>
    <SegmentedControlItem value="reply">{t("Reply")}</SegmentedControlItem>
    <SegmentedControlItem value="note">{t("Internal note")}</SegmentedControlItem>
  </SegmentedControl>
  <Textarea aria-label={internal ? t("Internal note") : t("Reply to requester")} class="min-h-24"
    placeholder={internal ? t("Add a note visible to your team…") : t("Reply to the requester…")}
    value={draft} onValueChange={(value) => { drafts[mode] = value }} />
  <div class="flex flex-wrap items-center gap-2">
    {#if !internal && store.state.savedReplies.length}
      <Menu>
        <MenuTrigger>
          {#snippet render({ props })}<Button {...props} type="button">{t("Macros")}</Button>{/snippet}
        </MenuTrigger>
        <MenuContent align="start" class="max-w-80">
          {#each store.state.savedReplies as reply (reply.id)}
            <MenuItem value={reply.id} class="h-auto py-1.5" onclick={() => {
              drafts.reply = draft.trim() ? `${draft.trim()}\n\n${reply.body}` : reply.body
              macroStatus = reply.status ?? null
            }}>
              <span class="flex min-w-0 flex-col">
                <span>{reply.title}</span>
                <span class="text-xs text-muted-foreground">
                  {reply.status ? t("Inserts the reply and sets {status}", { status: t(statusLabels[reply.status]) }) : t("Inserts the reply")}
                </span>
              </span>
            </MenuItem>
          {/each}
        </MenuContent>
      </Menu>
    {/if}
    {#if status}
      <span class="inline-flex h-7 items-center gap-1 rounded-full bg-muted ps-3 pe-1 text-xs">
        {t("Then set status to {status}", { status: t(statusLabels[status]) })}
        <Button type="button" variant="ghost" size="icon" class="size-5 rounded-full" aria-label={t("Keep the current status")} onclick={() => { macroStatus = null }}>
          <X {...icon} class="size-3" />
        </Button>
      </span>
    {/if}
    <Button type="submit" variant="primary" class="ms-auto" disabled={!draft.trim()} data-agent-confirm={internal
      ? `Adds an internal note to ticket #${ticket.number}: “${draft.trim()}”`
      : `Sends a reply to the requester on ticket #${ticket.number}${status ? ` and sets it to ${statusLabels[status]}` : ""}: “${draft.trim()}”`}>
      {#if !internal}<ArrowUp {...icon} />{/if}{internal ? t("Add note") : t("Send reply")}
    </Button>
  </div>
</form>
