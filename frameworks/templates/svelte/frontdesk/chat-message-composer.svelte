<script lang="ts">
  import { ArrowUp } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"
  import { onDestroy } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { cn } from "$lib/utils"

  import { currentAgentSource } from "./agent"
  import { useAskViewport } from "./ask-viewport.svelte"
  import AttachmentInput from "./comms-attachment-input.svelte"
  import { attachmentFromFile } from "./comms-attachments"
  import type { Conversation } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { conversation, label, replyToId }: { conversation: Conversation; label: string; replyToId?: string } = $props()
  const store = useStore()
  const t = useT()
  const viewport = useAskViewport()
  let body = $state("")
  let files = $state.raw<File[]>([])
  let typist = $state<string | null>(null)
  let sending = $state(false)
  let error = $state(false)
  let composer = $state<HTMLFormElement>()
  let previous = { width: 0, height: 0 }
  let timers: ReturnType<typeof setTimeout>[] = []
  let destroyed = false
  const text = $derived(body.trim())
  const prompt = $derived(t(replyToId ? "Write a reply" : "Write a message"))

  $effect(() => {
    const { width, height } = viewport
    const shrunk = width === previous.width && height < previous.height
    previous = { width, height }
    if (!shrunk || !composer?.contains(document.activeElement)) return
    const scroller = composer.closest<HTMLElement>("[data-fd-scroll]")
    if (!scroller) return
    // An on-screen keyboard can shrink the dock after focus has already revealed the textarea.
    const padding = parseFloat(getComputedStyle(scroller).scrollPaddingBottom) || 0
    const below = composer.getBoundingClientRect().bottom - scroller.getBoundingClientRect().bottom + padding
    if (below > 0) scroller.scrollBy({ top: below })
  })

  onDestroy(() => {
    destroyed = true
    timers.forEach(clearTimeout)
  })

  /** Sample typing presence. A connected workspace can subscribe to its realtime channel. */
  function nudgeTypist() {
    const actor = me(store.state)?.id
    const others = conversation.memberIds.filter((id) => id !== actor)
    const id = others[conversation.messages.length % Math.max(others.length, 1)]
    const name = store.state.team.find((person) => person.id === id)?.name
    if (!name) return
    timers.forEach(clearTimeout)
    timers = [
      setTimeout(() => { typist = name }, 700),
      setTimeout(() => { typist = null }, 3600),
    ]
  }

  async function send() {
    if ((!text && !files.length) || sending) return
    sending = true
    error = false
    const source = currentAgentSource()
    const body = text
    try {
      const attachments = await Promise.all(files.map(attachmentFromFile))
      if (destroyed) return
      withSource(source, () => store.actions.postMessage(conversation.id, body, { attachments, replyToId }))
      clear()
      nudgeTypist()
    } catch {
      error = true
    } finally {
      sending = false
    }
  }

  function clear() {
    body = ""
    files = []
  }
</script>

<form bind:this={composer} class="flex shrink-0 flex-col gap-2 border-t border-border p-3 sm:px-4" onsubmit={(event) => { event.preventDefault(); void send() }}>
  <Textarea
    aria-label={prompt}
    placeholder={prompt}
    rows={2}
    dir="auto"
    class="min-h-14 resize-none"
    readOnly={sending}
    bind:value={body}
    onkeydown={(event) => {
      if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
        event.preventDefault()
        event.currentTarget.form?.requestSubmit()
      }
    }}
  />
  <div class="flex items-start gap-2">
    <div class={cn("min-w-0", files.length > 0 ? "flex-1" : "shrink-0")} inert={sending}>
      <AttachmentInput {files} onChange={(next) => { files = next }} compact />
    </div>
    <span role="status" class="flex min-w-0 items-center gap-1.5 pt-2.5 text-[11.5px] leading-4 text-muted-foreground">
      {#if typist}
        <span aria-hidden="true" class="flex gap-0.5">
          {#each [0, 1, 2] as dot (dot)}
            <span class="size-1 rounded-full bg-current motion-safe:animate-pulse" style:animation-delay={dot * 160 + "ms"}></span>
          {/each}
        </span>
        <bdi class="truncate">{t("{name} is typing…").replace("{name}", typist)}</bdi>
      {/if}
    </span>
    <Button variant="primary" type="submit" size="sm" class="ms-auto mt-1" aria-busy={sending}
      disabled={sending || (!text && !files.length)}
      data-agent-confirm={"Sends a message to " + label + ": " + (text || files.map((file) => file.name).join(", "))}>
      <ArrowUp {...icon} />{t("Send")}
    </Button>
  </div>
  {#if error}<p role="alert" class="text-[12px] text-destructive">{t("The message couldn’t be sent. Try again.")}</p>{/if}
</form>
