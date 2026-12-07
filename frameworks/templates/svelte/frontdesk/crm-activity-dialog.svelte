<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { currentAgentSource } from "./agent"
  import { activityUrl, kindsIn } from "./crm-activity"
  import CrmDatePicker from "./crm-date-picker.svelte"
  import { asciiDigits, crmNow } from "./crm-values"
  import { NOW, type Activity } from "./data"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { close }: { close: () => void } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const today = new Date(NOW).toISOString().slice(0, 10)
  const initial = untrack(() => {
    const state = store.state
    const deal = state.deals.find((row) => row.id === router.query.get("deal"))
    const contact = state.contacts.find((row) => row.id === (deal?.contactId ?? router.query.get("contact")))
    const company = state.companies.find((row) => row.id === (deal?.companyId ?? contact?.companyId ?? router.query.get("company")))
    return { deal, contact, company }
  })
  let open = $state(true)
  let created: { url: string; source: ReturnType<typeof currentAgentSource> } | undefined
  let type = $state<Activity["type"]>("call")
  let title = $state("")
  let body = $state("")
  let day = $state<string | null>(today)
  let minutes = $state("")
  let companyId = $state(initial.company?.id ?? "none")
  let contactId = $state(initial.contact?.id ?? "none")
  let dealId = $state(initial.deal?.id ?? "none")
  let errors = $state<{ title?: string; day?: string; minutes?: string; save?: string }>({})
  let companies = $derived(store.state.companies)
  let contacts = $derived(store.state.contacts.filter((row) => companyId === "none" || row.companyId === companyId))
  let deals = $derived(store.state.deals.filter((row) => companyId === "none" || row.companyId === companyId))

  function options(rows: { id: string; name: string }[]) {
    return [{ value: "none", label: t("None") }, ...rows.map((row) => ({ value: row.id, label: row.name }))]
  }

  function chooseCompany(id: string) {
    companyId = id
    contactId = "none"
    dealId = "none"
  }

  function chooseContact(id: string) {
    contactId = id
    const contact = contacts.find((row) => row.id === id)
    if (companyId === "none" && contact?.companyId) companyId = contact.companyId
  }

  function chooseDeal(id: string) {
    dealId = id
    const deal = deals.find((row) => row.id === id)
    if (!deal) return
    const contact = store.state.contacts.find((row) => row.id === contactId)
    companyId = deal.companyId
    if (contact?.companyId !== deal.companyId) contactId = deal.contactId ?? "none"
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!open) return
    const next: typeof errors = {}
    const duration = type !== "note" && minutes.trim() !== "" ? Number(asciiDigits(minutes)) : undefined
    if (!title.trim()) next.title = t("Enter a title.")
    const form = event.currentTarget as HTMLFormElement
    if (!day || !Number.isFinite(Date.parse(day)) || form.querySelector("input:invalid")) {
      next.day = t("Enter a valid activity date.")
    }
    if (duration !== undefined && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) next.minutes = t("Enter 1 to 1,440 minutes.")
    errors = next
    if (Object.keys(next).length || !day) return
    const owner = me(store.state)
    if (!owner) return
    const at = day === today
      ? `${day}${new Date(crmNow()).toISOString().slice(10)}`
      : new Date(day + "T12:00:00Z").toISOString()
    try {
      const activity = store.actions.logActivity({
        type, title: title.trim(), body: body.trim(), ownerId: owner.id,
        companyId: companyId === "none" ? undefined : companyId,
        contactId: contactId === "none" ? undefined : contactId,
        dealId: dealId === "none" ? undefined : dealId,
        createdAt: at, completedAt: at, duration,
      }, "log")
      created = { url: activityUrl(activity.id), source: currentAgentSource() }
      open = false
    } catch (error) {
      errors = { save: error instanceof Error ? error.message : t("Could not log the activity.") }
    }
  }

  function afterClose(next: boolean) {
    if (next) return
    const destination = created
    if (destination) withSource(destination.source, () => router.navigate(destination.url))
    else close()
  }
</script>

<Dialog bind:open onOpenChangeComplete={afterClose}>
  <DialogBackdrop />
  <DialogContent class="max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto">
    <DialogHeader class="mb-4">
      <DialogTitle>{t("Log activity")}</DialogTitle>
      <DialogDescription><bdi>{t("Record a call, meeting or note and link it to your CRM records.")}</bdi></DialogDescription>
    </DialogHeader>
    <form novalidate onsubmit={submit} class="grid gap-4">
      <div class="grid gap-3 sm:grid-cols-2">
        <LabelledField label={t("Type")}><Choice label={t("Type")} value={type} options={kindsIn(t)} onChange={(value) => { type = value as Activity["type"] }} /></LabelledField>
        <LabelledField label={t("Activity date")} error={errors.day}><CrmDatePicker label={t("Activity date")} value={day} onChange={(value) => { day = value }} /></LabelledField>
      </div>
      <LabelledField label={t("Title")} error={errors.title}><Input value={title} oninput={(event) => { title = event.currentTarget.value }} autofocus maxlength={140} /></LabelledField>
      <LabelledField label={t("Notes")}><Textarea rows={3} value={body} oninput={(event) => { body = event.currentTarget.value }} placeholder={t("What happened and what comes next?")} /></LabelledField>
      <div class="grid gap-3 sm:grid-cols-2">
        <LabelledField label={t("Company")}><Choice label={t("Company")} value={companyId} options={options(companies)} onChange={chooseCompany} /></LabelledField>
        <LabelledField label={t("Contact")}><Choice label={t("Contact")} value={contactId} options={options(contacts)} onChange={chooseContact} /></LabelledField>
        <LabelledField label={t("Deal")}><Choice label={t("Deal")} value={dealId} options={options(deals)} onChange={chooseDeal} /></LabelledField>
        {#if type !== "note"}
          <LabelledField label={t("Duration (minutes)")} error={errors.minutes}>
            <Input inputmode="numeric" value={minutes} oninput={(event) => { minutes = event.currentTarget.value }} placeholder={t("Optional")} />
          </LabelledField>
        {/if}
      </div>
      {#if errors.save}<p role="alert" class="text-sm text-destructive">{errors.save}</p>{/if}
      <DialogFooter class="gap-2">
        <DialogClose>
          {#snippet render({ props, state, children })}<Button {...props} type="button">{@render children?.(state)}</Button>{/snippet}
          {t("Cancel")}
        </DialogClose>
        <Button variant="primary" type="submit">{t("Log activity")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
