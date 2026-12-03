<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Field, FieldControl, FieldLabel } from "$lib/components/keyframery/field"
  import { Input } from "$lib/components/keyframery/input"
  import { useKanbanState } from "$lib/components/keyframery/kanban"
  import { type Detail, metadataById, owners, row } from "./fixture"
  import ReleaseCover from "./release-cover.svelte"

  let { id, detail, onChange, close }: { id: string; detail: Detail; onChange: (detail: Detail) => void; close: () => void } = $props()
  const model = useKanbanState()
  let comment = $state("")
  let draft = $state.raw(untrack(() => detail))
  const source = $derived(metadataById[id])
  const readOnly = $derived($model.readOnly)

  function addComment(event: SubmitEvent) {
    event.preventDefault()
    const text = comment.trim()
    if (!text) return
    draft = { ...draft, comments: [...draft.comments, text] }
    comment = ""
  }
</script>

<Dialog open onOpenChange={(open) => { if (!open) close() }}>
  <DialogContent data-kanban-details class="max-h-[min(680px,90dvh)] overflow-y-auto">
    <DialogTitle>{$model.value.cards[id]?.title}</DialogTitle>
    <DialogDescription>{id}{source ? ` · ${owners[source.owner]}` : ""}</DialogDescription>
    <div class="grid gap-4 text-sm">
      {#if id === "CHK-171"}
        <ReleaseCover />
        <p>Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p>
      {/if}
      <div class="grid grid-cols-2 gap-3">
        <Field><FieldLabel>Label</FieldLabel><FieldControl disabled={readOnly} value={draft.label || source?.label || ""} oninput={(event) => { draft = { ...draft, label: event.currentTarget.value } }}>
          {#snippet render({ props })}<Input {...props} />{/snippet}
        </FieldControl></Field>
        <Field><FieldLabel>Due date</FieldLabel><FieldControl disabled={readOnly} value={draft.due || source?.date || ""} oninput={(event) => { draft = { ...draft, due: event.currentTarget.value } }}>
          {#snippet render({ props })}<Input {...props} />{/snippet}
        </FieldControl></Field>
      </div>
      <Field><FieldLabel>Attachment reference</FieldLabel><FieldControl disabled={readOnly} value={draft.attachment} placeholder="QA recording URL or file name" oninput={(event) => { draft = { ...draft, attachment: event.currentTarget.value } }}>
        {#snippet render({ props })}<Input {...props} />{/snippet}
      </FieldControl></Field>
      <label class={row}><input type="checkbox" disabled={readOnly} checked={draft.checked} onchange={(event) => { draft = { ...draft, checked: event.currentTarget.checked } }} /> QA payment retry verified</label>
      <section aria-label="Activity" class="grid gap-2">
        <h3 class="font-medium">Activity</h3>
        <p class="text-muted-foreground">Added to the checkout board.</p>
        {#each draft.comments as text}<p class="rounded-md bg-muted px-3 py-2">{text}</p>{/each}
        {#if !readOnly}
          <form class={row} onsubmit={addComment}>
            <Input aria-label="Comment" bind:value={comment} />
            <Button type="submit" size="sm" disabled={!comment.trim()}>Comment</Button>
          </form>
        {/if}
      </section>
    </div>
    <DialogFooter>
      <DialogClose data-kanban-play-close>{readOnly ? "Close" : "Cancel"}</DialogClose>
      {#if !readOnly}<Button variant="primary" onclick={() => { onChange(draft); close() }}>Save details</Button>{/if}
    </DialogFooter>
  </DialogContent>
</Dialog>
