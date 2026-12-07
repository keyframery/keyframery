<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import CrmDatePicker from "./crm-date-picker.svelte"
  import { closeDateError } from "./crm-fields"
  import { fill } from "./crm-strings"
  import { addDays, amountMessages, closeDateAt, parseUsd, today } from "./crm-values"
  import type { Lead } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { lead, open, onOpenChange }: { lead: Lead; open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const store = useStore()
  const t = useT()
  let initialName = $derived(fill(t("{company} · Clinic rollout"), { company: lead.company }))
  let name = $state(untrack(() => initialName))
  let amount = $state("")
  let closeDate = $state<string | null>(addDays(today(), 30))
  let attempted = $state(false)
  let dateError = $state("")
  let error = $state("")
  let cleanName = $derived(name.trim())
  let amountValue = $derived(parseUsd(amount, t.language))

  $effect(() => {
    if (!open) return
    name = initialName
    amount = ""
    closeDate = addDays(today(), 30)
    attempted = false
    dateError = ""
    error = ""
  })

  function submit(event: SubmitEvent & { currentTarget: EventTarget & HTMLFormElement }) {
    event.preventDefault()
    attempted = true
    const dateInput = event.currentTarget.querySelector<HTMLInputElement>("[data-close-date] input")
    const problem = closeDateError(closeDate, dateInput, t.language)
    dateError = problem ? t(problem) : ""
    if (!cleanName || amountValue.error || !closeDate || problem) return
    try {
      store.actions.convertLead(lead.id, { dealName: cleanName, value: amountValue.cents, expectedCloseAt: closeDateAt(closeDate) })
      onOpenChange(false)
    } catch (failure) {
      error = failure instanceof Error ? failure.message : t("The lead could not be converted.")
    }
  }
</script>

<Dialog {open} {onOpenChange}>
  <DialogBackdrop />
  <DialogContent>
    <DialogHeader>
      <DialogTitle>{t("Convert lead")}</DialogTitle>
      <DialogDescription>{fill(t("Convert {name} to a contact and open a deal for {company}."), { name: lead.name, company: lead.company })}</DialogDescription>
    </DialogHeader>
    <form onsubmit={submit} novalidate class="mt-4">
      <div class="grid gap-4">
        <LabelledField label={t("Deal name")} error={attempted && !cleanName ? t("Enter a deal name.") : undefined}>
          <Input value={name} onValueChange={(value) => { name = value }} required />
        </LabelledField>
        <LabelledField label={t("Deal value (USD)")} error={attempted && amountValue.error ? t(amountMessages[amountValue.error]) : undefined}>
          <Input inputmode="decimal" dir="ltr" class="text-start" value={amount} placeholder={t("0.00")}
            onValueChange={(value) => { amount = value }} required />
        </LabelledField>
        <LabelledField label={t("Expected close")} error={dateError || undefined}>
          <div data-close-date="" class="contents">
            <CrmDatePicker label={t("Expected close")} min={today()} value={closeDate} onChange={(value) => { closeDate = value; dateError = "" }} />
          </div>
        </LabelledField>
        {#if error}<p role="alert" class="text-[13px] text-destructive">{error}</p>{/if}
      </div>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="primary" type="submit" data-agent-confirm={`Converts ${lead.name} to a contact and opens the deal "${cleanName || initialName}".`}>
          {t("Convert lead")}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
