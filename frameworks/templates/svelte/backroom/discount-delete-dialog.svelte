<script lang="ts">
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { ids, onClose }: { ids: string[] | null; onClose: (done: boolean) => void } = $props()
  const store = useStore()
  const { actions } = store
  let typed = $state("")
  let many = $derived((ids?.length ?? 0) > 1)
  let codes = $derived(store.state.discounts.filter((d) => ids?.includes(d.id)).map((d) => d.code))
  let confirmed = $derived(!many || typed.trim() === "DELETE")

  $effect(() => {
    if (ids) typed = ""
  })

  function remove() {
    if (ids && confirmed) actions.deleteDiscounts(ids)
    onClose(true)
  }
</script>

<AlertDialog open={!!ids} onOpenChange={(open) => !open && onClose(false)}>
  <AlertDialogBackdrop />
  <AlertDialogContent>
    <AlertDialogHeader>
      <AlertDialogTitle>{many ? `Delete ${codes.length} discounts?` : `Delete ${codes[0]}?`}</AlertDialogTitle>
      <AlertDialogDescription>
        Customers can't use {many ? "these codes" : "this code"} any more. Orders that already used {many ? "them" : "it"} keep their discount.
      </AlertDialogDescription>
    </AlertDialogHeader>
    {#if many}
      <LabelledField label="Type DELETE to confirm">
        <Input value={typed} autocomplete="off" spellcheck={false} onValueChange={(value) => typed = value} />
      </LabelledField>
    {/if}
    <AlertDialogFooter>
      <AlertDialogClose>Keep</AlertDialogClose>
      <AlertDialogClose variant="destructive" disabled={!confirmed} data-agent-confirm={`Deletes ${codes.join(", ")}`} onclick={remove}>
        Delete
      </AlertDialogClose>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
