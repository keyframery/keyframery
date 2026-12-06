<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  let { onClose }: { onClose: () => void } = $props()
  const t = useT()
  const router = useRouter()
  const store = useStore()
  let other = $state<string | null>(null)
  let error = $state("")
  const memberId = $derived(me(store.state)?.id)
  const options = $derived(store.state.team
    .filter((member) => member.id !== memberId && member.status === "active")
    .map((member) => ({ value: member.id, label: member.name }))
    .sort((a, b) => a.label.localeCompare(b.label)))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!other) return
    try {
      const id = store.actions.startDirectMessage(other)
      onClose()
      router.navigate("/chat/dm/" + encodeURIComponent(id))
    } catch (cause) {
      error = cause instanceof Error ? cause.message : t("The message couldn’t be sent. Try again.")
    }
  }
</script>

<Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
  <DialogBackdrop />
  <DialogContent>
    <form class="flex flex-col gap-4" onsubmit={submit}>
      <DialogHeader><DialogTitle>{t("New direct message")}</DialogTitle></DialogHeader>
      <LabelledField label={t("Choose a teammate")} {error}>
        <Choice label={t("Choose a teammate")} placeholder={t("Choose a teammate")} value={other} {options} onChange={(value) => { error = ""; other = value }} />
      </LabelledField>
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="primary" type="submit" disabled={!other}>{t("Open conversation")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
