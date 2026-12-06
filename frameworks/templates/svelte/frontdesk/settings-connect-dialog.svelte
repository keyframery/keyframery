<script lang="ts">
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import { isEmail } from "./auth-service"
  import type { Integration } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { integration, onClose }: { integration: Integration; onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  let email = $state(untrack(() => me(store.state)?.email ?? ""))
  let error = $state("")

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!isEmail(email)) {
      error = t("Enter a valid email address.")
      return
    }
    store.actions.setIntegration(integration.id, true, email.trim().toLowerCase())
    onClose()
  }
</script>

<Dialog open onOpenChange={(next) => { if (!next) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form novalidate onsubmit={submit} class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>{t("Connect {name}").replace("{name}", integration.name)}</DialogTitle>
        <DialogDescription>{t("Choose an email for this demo connection.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Account email")} {error}>
        <Input type="email" dir="ltr" autocomplete="email" value={email} onValueChange={(value) => { email = value; error = "" }} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary" data-agent-confirm={`Connects ${integration.name} as ${email.trim()}`}>{t("Connect")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
