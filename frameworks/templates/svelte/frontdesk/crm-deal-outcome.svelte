<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import {
    Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  } from "$lib/components/keyframery/dialog"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { DealOutcome } from "./crm-deal-stage.svelte"
  import { fill } from "./crm-strings"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { outcome, close }: { outcome: DealOutcome; close: () => void } = $props()
  const store = useStore()
  const t = useT()
  let reason = $state("")
  let error = $state("")
  let lost = $derived(outcome.stage.kind === "lost")

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!reason.trim()) {
      error = t("Enter a reason for closing this deal.")
      return
    }
    try {
      store.actions.moveDeal(outcome.deal.id, outcome.stage.id, { reason: reason.trim() })
      close()
    } catch (failure) {
      error = failure instanceof Error ? failure.message : t("Could not close this deal.")
    }
  }
</script>

<Dialog open onOpenChange={(open) => { if (!open) close() }}>
  <DialogBackdrop />
  <DialogContent>
    <form class="grid gap-4" onsubmit={submit}>
      <DialogHeader>
        <DialogTitle>{t(lost ? "Mark deal lost" : "Mark deal won")}</DialogTitle>
        <DialogDescription>{fill(t("Record why {deal} closed. The reason will be saved on the deal."), { deal: outcome.deal.name })}</DialogDescription>
      </DialogHeader>
      <LabelledField name="reason" label={t(lost ? "Reason lost" : "Reason won")} {error}>
        <Textarea value={reason} rows={3} oninput={(event) => { reason = event.currentTarget.value; error = "" }} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>
          {#snippet render({ props })}<Button {...props} variant="ghost">{t("Cancel")}</Button>{/snippet}
        </DialogClose>
        <Button type="submit" variant={lost ? "destructive" : "primary"}
          data-agent-confirm={`Marks ${outcome.deal.name} ${lost ? "lost" : "won"} with reason: ${reason.trim()}`}>
          {t(lost ? "Mark lost" : "Mark won")}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
