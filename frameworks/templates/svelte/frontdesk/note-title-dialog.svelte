<script lang="ts">
  import { Pencil, Plus } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import type { Note } from "./data"
  import { useT } from "./i18n"
  import { icon, LabelledField } from "./kit"

  let { note, onSave }: { note?: Note; onSave: (title: string) => void } = $props()
  const t = useT()
  let open = $state(false)
  let title = $state("")
  let error = $state("")

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const next = title.trim()
    if (!next) {
      error = t("Enter a title.")
      return
    }
    try {
      if (next !== note?.title) onSave(next)
      open = false
    } catch {
      error = t("Couldn’t save the title. Try again.")
    }
  }
</script>

<Dialog {open} onOpenChange={(next) => {
  open = next
  if (next) {
    title = note?.title ?? ""
    error = ""
  }
}}>
  <DialogTrigger>
    {#snippet render({ props, state, children })}
      <Button {...props} variant={note ? "default" : "primary"}>{@render children?.(state)}</Button>
    {/snippet}
    {#if note}<Pencil {...icon} />{:else}<Plus {...icon} />{/if}
    {t(note ? "Rename" : "New note")}
  </DialogTrigger>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:420px]" initialFocus="input[name=note-title]">
    <form class="flex flex-col gap-5" novalidate onsubmit={submit}>
      <DialogHeader class="pr-0"><DialogTitle>{t(note ? "Rename note" : "New note")}</DialogTitle></DialogHeader>
      <LabelledField label={t("Title")} {error}>
        <Input name="note-title" dir="auto" required maxlength={160} value={title} onValueChange={(value) => { title = value; error = "" }} />
      </LabelledField>
      <DialogFooter class="mt-0">
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button type="submit" variant="primary">{t(note ? "Save title" : "Create note")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
