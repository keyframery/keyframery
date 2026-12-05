<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import {
    CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
    DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
  } from "$lib/components/keyframery/date-picker"
  import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Field, FieldControl, FieldLabel } from "$lib/components/keyframery/field"
  import { Input } from "$lib/components/keyframery/input"
  import { useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import Choice from "./choice.svelte"
  import { checkoutToday, destinationOptions, labelNames, metadataById, owners, row, sameFields, writable, type Detail } from "./fixture"
  import ReleaseCover from "./release-cover.svelte"

  let { id, detail, onChange, close }: { id: string; detail: Detail; onChange: (detail: Detail) => void; close: () => void } = $props()
  const board = useKanban()
  const model = useKanbanState((state) => [state.value, !writable(state), state.wipMode, state.visibleCardIds, state.message] as const, sameFields)
  const [value, locked, wipMode, visible, message] = $derived($model)
  const origin = $derived(value.columnOrder.find((key) => value.cardOrder[key].includes(id)) ?? "")
  let status = $state(untrack(() => origin))
  let comment = $state("")
  let draft = $state.raw(untrack(() => detail))
  let denied = $state(false)
  const source = $derived(metadataById[id])
  const destinations = $derived(destinationOptions(value, [id], wipMode))

  function addComment(event: SubmitEvent) {
    event.preventDefault()
    const text = comment.trim()
    if (!text) return
    draft = { ...draft, comments: [...draft.comments, text] }
    comment = ""
  }

  function save(event: MouseEvent) {
    if (status !== origin && !board.moveCards([id], status, undefined, event)) {
      denied = true
      return
    }
    if (status !== origin && visible) board.showColumn(status)
    onChange(draft)
    close()
  }
</script>

<Dialog open onOpenChange={(open) => { if (!open) close() }}>
  <DialogContent data-kanban-details="true" class="@container max-h-[min(700px,90dvh)] overflow-y-auto">
    <DialogTitle>{value.cards[id]?.title}</DialogTitle>
    <DialogDescription>{id}{source ? ` · ${owners[source.owner]}` : ""}</DialogDescription>
    <div class="grid gap-5 text-sm @min-[540px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <section aria-label="Card activity" class="grid content-start gap-3">
        {#if id === "CHK-171"}
          <ReleaseCover />
          <p class="text-muted-foreground">Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p>
        {/if}
        <h3 class="font-medium">Activity</h3>
        <p class="text-muted-foreground">Added to the checkout board.</p>
        {#each draft.comments as text}<p class="rounded-md bg-muted px-3 py-2">{text}</p>{/each}
        {#if !locked}
          <form class="grid gap-2" onsubmit={addComment}>
            <Textarea aria-label="Comment" placeholder="Write a comment…" rows={2} value={comment} oninput={(event) => { comment = event.currentTarget.value }} />
            <Button class="justify-self-end" type="submit" size="sm" disabled={!comment.trim()}>Comment</Button>
          </form>
        {/if}
      </section>
      <section aria-label="Card properties" class="grid min-w-0 content-start gap-3 @min-[540px]:border-s @min-[540px]:border-border @min-[540px]:ps-5">
        <div class="grid gap-1.5"><span class="text-xs text-muted-foreground">Status</span>
          <Choice name="Status" value={status} disabled={locked} items={destinations.map((option) => ({
            ...option, title: option.disabled ? `${value.columns[option.id].title} · Full` : value.columns[option.id].title,
          }))} onChange={(next) => { status = next; denied = false }} />
        </div>
        <div class="grid gap-1.5"><span class="text-xs text-muted-foreground">Label</span>
          <Choice name="Label" value={draft.label || "none"} disabled={locked}
            items={[{ id: "none", title: "No label" }, ...labelNames.map((label) => ({ id: label, title: label, label }))]}
            onChange={(label) => { draft = { ...draft, label: label === "none" ? "" : label } }} />
        </div>
        <div class="grid gap-1.5"><span class="text-xs text-muted-foreground">Due date</span>
          <DatePicker disabled={locked} value={draft.due || null} today={checkoutToday}
            onValueChange={(next) => { draft = { ...draft, due: typeof next === "string" ? next : "" } }}>
            <DatePickerField class="w-full"><DatePickerInput aria-label="Due date" /><DatePickerTrigger /></DatePickerField>
            <DatePickerContent>
              <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
              <CalendarGrid />
            </DatePickerContent>
          </DatePicker>
        </div>
        <Field><FieldLabel>Attachment reference</FieldLabel>
          <FieldControl disabled={locked} value={draft.attachment} placeholder="URL or file name" oninput={(event) => { draft = { ...draft, attachment: event.currentTarget.value } }}>
            {#snippet render({ props })}<Input {...props} />{/snippet}
          </FieldControl>
        </Field>
        {#if id === "CHK-171"}
          <label class={row}><Checkbox aria-label="QA payment retry verified" disabled={locked} checked={draft.checked} onCheckedChange={(checked) => { draft = { ...draft, checked: checked === true } }} /> QA payment retry verified</label>
        {/if}
        {#if denied}<p role="alert" class="text-xs text-destructive">{message}</p>{/if}
      </section>
    </div>
    <DialogFooter>
      <DialogClose data-kanban-play-close="true">{locked ? "Close" : "Cancel"}</DialogClose>
      {#if !locked}<Button variant="primary" onclick={save}>Save details</Button>{/if}
    </DialogFooter>
  </DialogContent>
</Dialog>
