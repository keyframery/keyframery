<script lang="ts">
  import { CheckCircle2, MessageCircle } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { currentAgentSource } from "./agent"
  import { isEmail } from "./auth-service"
  import { useT } from "./i18n"
  import { icon, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { publicPage = false }: { publicPage?: boolean } = $props()
  const t = useT()
  const { actions } = useStore()
  const emptyRequest = { name: "", email: "", subject: "", message: "" }
  type Field = keyof typeof emptyRequest
  let draft = $state({ ...emptyRequest })
  let errors = $state<Partial<Record<Field, string>>>({})
  let failure = $state(false)
  let reference = $state("")

  function change(field: Field, value: string) {
    draft[field] = value
    errors[field] = undefined
    failure = false
  }

  function reset() {
    draft = { ...emptyRequest }
    errors = {}
    failure = false
    reference = ""
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const next: typeof errors = {}
    if (!draft.name.trim()) next.name = t("Enter your name.")
    if (!isEmail(draft.email)) next.email = t("Enter a valid email address.")
    if (!draft.subject.trim()) next.subject = t("Enter a subject.")
    if (!draft.message.trim()) next.message = t("Describe your question.")
    errors = next
    if (Object.keys(next).length) return
    try {
      const request = withSource(currentAgentSource(), () => actions.sendSupportRequest({ ...draft, source: publicPage ? "public" : "admin" }))
      reference = request.id.slice(-8).toUpperCase()
      draft = { ...emptyRequest }
    } catch {
      failure = true
    }
  }
</script>

<Dialog onOpenChangeComplete={(open) => { if (!open && reference) reset() }}>
  <DialogTrigger class="h-9"><MessageCircle {...icon} />{t("Contact support")}</DialogTrigger>
  <DialogBackdrop />
  <DialogContent class="max-h-[calc(100svh-2rem)] overflow-y-auto">
    <DialogHeader>
      <DialogTitle>{t(reference ? "Request received" : "Contact support")}</DialogTitle>
      <DialogDescription>{t(reference ? "Your request was saved for this demo session." : "Describe the issue without including patient information.")}</DialogDescription>
    </DialogHeader>
    {#if reference}
      <p role="status" class="flex items-center gap-2 rounded-lg border bg-muted/40 p-3 text-sm">
        <CheckCircle2 {...icon} />{t("Request reference")} <bdi class="font-mono">{reference}</bdi>
      </p>
      <DialogFooter>
        <Button onclick={reset}>{t("Send another request")}</Button>
        <DialogClose variant="primary">{t("Close")}</DialogClose>
      </DialogFooter>
    {:else}
      <form class="flex flex-col gap-4" novalidate onsubmit={submit}>
        <div class="grid gap-4 sm:grid-cols-2">
          <LabelledField label={t("Your name")} error={errors.name}>
            <Input required autocomplete="name" maxlength={100} value={draft.name} onValueChange={(value) => change("name", value)} />
          </LabelledField>
          <LabelledField label={t("Work email")} error={errors.email}>
            <Input required dir="ltr" type="email" autocomplete="email" maxlength={254} value={draft.email} onValueChange={(value) => change("email", value)} />
          </LabelledField>
        </div>
        <LabelledField label={t("Subject")} error={errors.subject}>
          <Input required dir="auto" maxlength={120} value={draft.subject} onValueChange={(value) => change("subject", value)} />
        </LabelledField>
        <LabelledField label={t("How can we help?")} error={errors.message}>
          <Textarea required dir="auto" rows={4} maxlength={2000} value={draft.message} onValueChange={(value) => change("message", value)} />
        </LabelledField>
        {#if failure}<p role="alert" class="text-sm text-destructive">{t("The request could not be saved. Try again.")}</p>{/if}
        <DialogFooter>
          <DialogClose>{t("Cancel")}</DialogClose>
          <Button type="submit" variant="primary" data-agent-confirm="Submits the contact details and message to support.">{t("Send request")}</Button>
        </DialogFooter>
      </form>
    {/if}
  </DialogContent>
</Dialog>
