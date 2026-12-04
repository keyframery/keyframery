<script lang="ts">
  import { MessageSquareReply, Pencil } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import type { Review } from "./data"
  import { day } from "./format"
  import { icon } from "./kit"
  import { customerOf, useStore } from "./store.svelte"
  import { untrack } from "svelte"

  let { review, autoFocus }: { review: Review; autoFocus: boolean } = $props()
  const store = useStore()
  const { actions } = store
  let currentState = $derived(store.state)
  let editing = $state(untrack(() => !review.reply))
  let text = $state(untrack(() => review.reply?.text ?? ""))
  let error = $state<string | null>(null)
  let first = $derived(customerOf(currentState, review.customerId)?.name.split(" ")[0] ?? "there")

  function edit() {
    text = review.reply?.text ?? ""
    editing = true
  }

  function remove() {
    actions.removeReply(review.id)
    text = ""
    editing = true
  }

  function changeText(value: string) {
    text = value
    error = null
  }

  function closeEditor() {
    editing = false
    error = null
  }

  function post() {
    const value = text.trim()
    if (value.length < 2) {
      error = "Write a reply first."
      return
    }
    actions.replyToReview(review.id, value)
    closeEditor()
  }
</script>

{#if review.reply && !editing}
  <div class="flex flex-col gap-2 rounded-[12px] bg-muted/50 p-4" aria-label="Your reply">
    <div class="flex items-center justify-between gap-3">
      <span class="flex min-w-0 items-center gap-2 text-[12px]">
        <MessageSquareReply {...icon} class="shrink-0 text-muted-foreground rtl:-scale-x-100" />
        <span class="truncate font-medium">{currentState.settings.name} replied</span>
        <span class="shrink-0 text-muted-foreground">· {review.reply.by.split(" ")[0]}, {day(review.reply.at)}</span>
      </span>
      <span class="-me-1.5 flex shrink-0 items-center gap-1">
        <Button size="sm" variant="ghost" onclick={edit}>
          <Pencil {...icon} />
          Edit
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onclick={remove}
          data-agent-confirm="Removes the shop's public reply"
        >
          Remove
        </Button>
      </span>
    </div>
    <p class="text-[13px] leading-[1.55] text-pretty">{review.reply.text}</p>
  </div>
{:else}
  <div class="flex flex-col gap-2 border-t border-border pt-5">
    <label for={`reply-${review.id}`} class="text-[13px] font-medium">{review.reply ? "Edit your reply" : "Reply"}</label>
    <Textarea
      id={`reply-${review.id}`}
      aria-label="Reply to the review"
      data-page-autofocus={autoFocus ? "" : undefined}
      placeholder={review.rating <= 3 ? `Sorry to hear that, ${first}. …` : `Thank you, ${first}! …`}
      value={text}
      aria-invalid={error ? true : undefined}
      onValueChange={changeText}
      onkeydown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) post()
      }}
      class="min-h-[88px]"
    />
    {#if error}
      <p class="text-[12px] text-destructive">{error}</p>
    {/if}
    <div class="flex items-center justify-between gap-3">
      <span class="text-[12px] text-muted-foreground">Shows under the review in the shop, and {first} gets an email.</span>
      <span class="flex shrink-0 items-center gap-2">
        {#if review.reply}
          <Button size="sm" variant="ghost" onclick={() => closeEditor()}>Cancel</Button>
        {/if}
        <Button size="sm" variant="primary" onclick={post} disabled={!text.trim()}>{review.reply ? "Save reply" : "Post reply"}</Button>
      </span>
    </div>
  </div>
{/if}
