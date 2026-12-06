<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"
  import { onDestroy } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "$lib/components/keyframery/password-input"

  import { currentAgentSource } from "./agent"
  import { confirmIdentity } from "./auth-service"
  import type { Member } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { onClose, person }: { onClose: () => void; person: Member } = $props()
  const store = useStore()
  const t = useT()
  let credential = $state("")
  let error = $state("")
  let pending = $state(false)
  let closed = false
  onDestroy(() => { closed = true })

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (pending || !credential) return
    const source = currentAgentSource()
    pending = true
    const valid = await confirmIdentity(store.state, person.email, credential)
    if (closed) return
    pending = false
    if (!valid) {
      error = t("Please enter your current password or a valid code.")
      return
    }
    withSource(source, () => store.actions.setTwoStep(false))
    onClose()
  }
  let label = $derived(t("Password or authenticator code"))
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Turn off two-step sign-in?")}</DialogTitle>
        <DialogDescription>{t("Enter your current password or a valid code to turn off two-step sign-in.")}</DialogDescription>
      </DialogHeader>
      <LabelledField {label} {error}>
        <PasswordInput dir="ltr" autoComplete="current-password" value={credential} onValueChange={(value) => { credential = value; error = "" }}>
          <PasswordInputControl aria-label={label} />
          <PasswordInputToggle aria-label={t("Show or hide password")} />
        </PasswordInput>
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="destructive" disabled={pending || !credential} data-agent-confirm={`Disables two-step sign-in for ${person.name}`}>
          {t("Turn off")}
        </Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
