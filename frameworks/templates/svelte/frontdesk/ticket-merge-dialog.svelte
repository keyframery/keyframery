<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import type { Ticket } from "./data"
  import { Choice, LabelledField } from "./kit"
  import { usePeopleT } from "./people-strings"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { activityOrder, ticketPath } from "./tickets-kit.svelte"

  let { ticket, open, onOpenChange }: { ticket: Ticket; open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  let target = $state<string | null>(null)
  let merged: string | undefined
  const candidates = $derived(store.state.tickets.filter((row) => row.id !== ticket.id && !row.mergedIntoId && row.status !== "closed").sort(activityOrder))
  const destination = $derived(candidates.find((row) => row.id === target))

  function merge() {
    if (!destination) return
    const id = destination.id
    store.actions.mergeTickets(ticket.id, id)
    merged = id
    onOpenChange(false)
  }

  function finish(open: boolean) {
    if (open) return
    target = null
    if (merged) {
      const to = ticketPath(merged)
      merged = undefined
      router.navigate(to)
    }
  }
</script>

<Dialog {open} {onOpenChange} onOpenChangeComplete={finish}>
  <DialogBackdrop />
  <DialogContent>
    <div class="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("Merge ticket #{number}", { number: ticket.number })}</DialogTitle>
        <DialogDescription>{t("Copy the conversation into another ticket and close this one. This can’t be undone.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Destination ticket")}>
        <Choice label={t("Destination ticket")} value={target} placeholder={t("Choose a ticket")} onChange={(value) => { target = value }}
          options={candidates.map((row) => ({ value: row.id, label: `#${row.number} · ${row.subject}` }))}
        />
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="destructive" disabled={!destination} data-agent-confirm={destination ? `Merges ticket #${ticket.number} into #${destination.number} and closes #${ticket.number}` : undefined} onclick={merge}>
          {t("Merge tickets")}
        </Button>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
