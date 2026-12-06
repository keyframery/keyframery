<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import {
    Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { feedKinds, type FeedEntry } from "./data"
  import { kindName } from "./feed-kit"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"

  let { entry, close }: { entry: FeedEntry; close: () => void } = $props()
  const { actions } = useStore()
  const t = useT()
  let title = $state(untrack(() => entry.title))
  let body = $state(untrack(() => entry.body))
  let kind = $state(untrack(() => entry.kind))
  let error = $state<{ title?: string; body?: string; save?: string }>({})
  let open = $state(true)

  function submit(event: SubmitEvent) {
    event.preventDefault()
    error = { title: title.trim() ? undefined : t("Add a headline."), body: body.trim() ? undefined : t("Say a little more.") }
    if (error.title || error.body) return
    try {
      actions.updateFeedEntry(entry.id, { title: title.trim(), body: body.trim(), kind })
      open = false
    } catch (problem) {
      error = { save: problem instanceof Error ? problem.message : t("Could not save this post.") }
    }
  }
</script>

<Dialog {open} onOpenChange={(next) => { open = next }} onOpenChangeComplete={(next) => { if (!next) close() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:520px]">
    <form novalidate class="flex flex-col gap-4" onsubmit={submit}>
      <DialogHeader>
        <DialogTitle>{t("Edit post")}</DialogTitle>
        <DialogDescription>{t("Changes show for everyone who follows the feed.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Headline")} error={error.title}><Input value={title} dir="auto" oninput={(event) => { title = event.currentTarget.value }} /></LabelledField>
      <LabelledField label={t("Details")} error={error.body}><Textarea rows={4} value={body} dir="auto" oninput={(event) => { body = event.currentTarget.value }} /></LabelledField>
      <LabelledField label={t("Kind of post")}>
        <Choice label={t("Kind of post")} value={kind} onChange={(value) => { kind = value as FeedEntry["kind"] }}
          options={feedKinds.map((value) => ({ value, label: t(kindName[value]) }))} />
      </LabelledField>
      {#if error.save}<p role="alert" class="text-[13px] text-destructive">{error.save}</p>{/if}
      <DialogFooter>
        <DialogClose>
          {#snippet render({ props })}<Button {...props} variant="ghost">{t("Cancel")}</Button>{/snippet}
        </DialogClose>
        <Button type="submit" variant="primary">{t("Save")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
