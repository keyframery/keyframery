<script lang="ts">
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import { isEmail } from "./auth-service"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { availableSeats, roleOptions } from "./settings-team"
  import { useStore } from "./store.svelte"

  let { onClose }: { onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let options = $derived(roleOptions(store.state))
  let draft = $state(untrack(() => ({ name: "", email: "", role: options.find(({ value }) => value === "member")?.value ?? options[0]?.value ?? "" })))
  let error = $state("")
  let actionError = $state("")
  let role = $derived(options.find(({ value }) => value === draft.role))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const email = draft.email.trim().toLowerCase()
    if (!isEmail(email)) {
      error = t("Enter a valid email address.")
      return
    }
    if (store.state.team.some((member) => member.email.toLowerCase() === email)) {
      error = t("A teammate already uses that address.")
      return
    }
    if (!role || !availableSeats(store.state)) return
    try {
      store.actions.inviteMember(email, role.value, draft.name.trim() || undefined)
      onClose()
    } catch {
      actionError = t("The invitation could not be created. Review the details and try again.")
    }
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Invite to the team")}</DialogTitle>
        <DialogDescription>{t("Choose a role for your new teammate.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Name")} hint={t("Optional")}>
        <Input autocomplete="name" maxlength={100} value={draft.name} onValueChange={(value) => (draft = { ...draft, name: value })} />
      </LabelledField>
      <LabelledField label={t("Email")} {error}>
        <Input autocomplete="email" type="email" dir="ltr" maxlength={254} value={draft.email} onValueChange={(value) => { draft = { ...draft, email: value }; error = "" }} />
      </LabelledField>
      <LabelledField label={t("Role")}>
        <Choice label={t("Role")} value={draft.role} {options} onChange={(value) => (draft = { ...draft, role: value })} />
      </LabelledField>
      {#if actionError}<p role="alert" class="text-xs text-destructive">{actionError}</p>{/if}
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" disabled={!role || !availableSeats(store.state)} data-agent-confirm={`Invites ${draft.email.trim()} as ${role?.label}`}>{t("Send invitation")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
