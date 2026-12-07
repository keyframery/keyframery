<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Role } from "./data"
  import { LabelledField } from "./kit"
  import { usePeopleLabel, usePeopleT } from "./people-strings"
  import { rolePath } from "./roles-paths"
  import { useRouter } from "./router.svelte"
  import { stripIsolates } from "./store-messages"
  import { useStore } from "./store.svelte"

  let { source, onClose }: { source?: Role; onClose: () => void } = $props()
  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const label = usePeopleLabel()
  let name = $state(untrack(() => source ? stripIsolates(t("{name} copy", { name: label(source.name) })) : ""))
  let description = $state("")
  let error = $state("")
  let failure = $state("")
  let open = $state(true)
  let saved = $state("")
  let title = $derived(t(source ? "Duplicate role" : "Create role"))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) { error = t("Enter a role name."); return }
    if (store.state.roles.some((role) => role.name.toLowerCase() === trimmed.toLowerCase())) {
      error = t("Choose a name that isn’t already in use.")
      return
    }
    try {
      const role = source
        ? store.actions.duplicateRole(source.id, trimmed)
        : store.actions.createRole({ name: trimmed, description: description.trim(), permissions: [] })
      saved = role.id
      open = false
    } catch (cause) {
      failure = cause instanceof Error ? cause.message : t("The role could not be saved.")
    }
  }
</script>

<Dialog bind:open onOpenChangeComplete={(next) => { if (!next) { onClose(); if (saved) router.navigate(rolePath(saved)) } }}>
  <DialogBackdrop />
  <DialogContent>
    <form onsubmit={submit} class="flex flex-col gap-4" novalidate>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{source ? t("Copy the permissions from {name} into a new role.", { name: label(source.name) }) : t("Name the role, then choose its permissions.")}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Role name")} {error}>
        <Input value={name} maxlength={60} oninput={(event) => { name = event.currentTarget.value; error = ""; failure = "" }} />
      </LabelledField>
      {#if !source}
        <LabelledField label={t("Description")}>
          <Textarea value={description} maxlength={200} rows={3} oninput={(event) => { description = event.currentTarget.value }} />
        </LabelledField>
      {/if}
      {#if failure}<p role="alert" class="text-[13px] text-destructive">{failure}</p>{/if}
      <DialogFooter>
        <DialogClose>{t("Cancel")}</DialogClose>
        <Button variant="primary" type="submit" data-agent-confirm={source ? `Copies the permissions from ${source.name} into a new role` : "Creates a new role with no access"}>{title}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
