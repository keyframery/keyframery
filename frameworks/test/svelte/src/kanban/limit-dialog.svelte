<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import { sameFields } from "./fixture"

  let { id, close }: { id: string; close: () => void } = $props()
  const board = useKanban()
  const model = useKanbanState((state) => [state.value.columns[id], state.message] as const, sameFields)
  const [column, message] = $derived($model)
  let input = $state(untrack(() => column?.wipLimit?.toString() ?? ""))
  let denied = $state(false)
  const valid = $derived(!input.trim() || /^\d+$/.test(input.trim()) && Number.isSafeInteger(Number(input)))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!valid) return
    if (board.setColumnLimit(id, input.trim() ? Number(input) : undefined, event)) close()
    else denied = true
  }
</script>

{#if column}
  <Dialog open onOpenChange={(open) => { if (!open) close() }}>
    <DialogContent>
      <DialogTitle>Limit for {column.title}</DialogTitle>
      <DialogDescription>Leave the limit blank to allow any number of cards.</DialogDescription>
      <form class="grid gap-3" onsubmit={submit}>
        <Input inputmode="numeric" aria-label="Card limit" value={input} oninput={(event) => { input = event.currentTarget.value; denied = false }} />
        {#if !valid}<p class="text-xs text-destructive">Enter zero or a positive whole number.</p>{/if}
        {#if denied}<p role="alert" class="text-xs text-destructive">{message}</p>{/if}
        <DialogFooter><DialogClose>Cancel</DialogClose><Button type="submit" variant="primary" disabled={!valid}>Save limit</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
{/if}
