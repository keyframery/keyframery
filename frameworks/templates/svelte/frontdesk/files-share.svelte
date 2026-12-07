<script lang="ts">
  import { X } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"

  import type { FileShare, WorkspaceFile } from "./data"
  import FileForm from "./files-form.svelte"
  import { useFilesText } from "./files-strings"
  import { useT } from "./i18n"
  import { Choice, icon, LabelledField, PersonAvatar } from "./kit"
  import { useStore } from "./store.svelte"

  let { file, onClose }: { file: WorkspaceFile; onClose: () => void } = $props()
  const store = useStore()
  const t = useT()
  const f = useFilesText()
  let draft = $state.raw<FileShare[]>(untrack(() => file.sharedWith))
  let member = $state<string | null>(null)
  let choices = $derived(store.state.team.filter(({ id, status }) => id !== file.ownerId && status === "active" && !draft.some(({ memberId }) => id === memberId)))
  let dirty = $derived(draft.length !== file.sharedWith.length || draft.some((share) => !file.sharedWith.some((current) => current.memberId === share.memberId && current.access === share.access)))

  function addMember() {
    if (!member) return
    draft = [...draft, { memberId: member, access: "view" }]
    member = null
  }
</script>

<FileForm title={f("Share file")} description={f("Manage access for workspace members.")} verb={t("Save")} {onClose}
  confirm={`Changes workspace member access to ${file.name}`} disabled={!dirty}
  onSave={() => { store.actions.shareFile(file.id, draft); onClose() }}
>
  {#if choices.length > 0}
    <div class="flex min-w-0 items-end gap-2">
      <LabelledField class="flex-1" label={f("Choose a member")}>
        <Choice label={f("Choose a member")} value={member} onChange={(value) => { member = value }} placeholder={f("Choose a member")}
          options={choices.map(({ id, name }) => ({ value: id, label: name }))} />
      </LabelledField>
      <Button type="button" disabled={!member} onclick={addMember}>{f("Add member")}</Button>
    </div>
  {/if}
  {#if draft.length}
    <ul class="max-h-60 divide-y divide-border overflow-auto">
      {#each draft as share (share.memberId)}
        {@const person = store.state.team.find(({ id }) => id === share.memberId)}
        <li class="flex min-w-0 items-center gap-2 py-2 text-[13px]">
          <PersonAvatar {person} />
          <span class="min-w-0 flex-1 wrap-break-word">{person?.name ?? share.memberId}</span>
          <Choice label={`${f("Shared with")} ${person?.name ?? share.memberId}`} class="w-20 shrink-0" value={share.access}
            onChange={(access) => { draft = draft.map((row) => row.memberId === share.memberId ? { ...row, access: access as FileShare["access"] } : row) }}
            options={[{ value: "view", label: f("View") }, { value: "edit", label: f("Edit") }]} />
          <Button type="button" variant="ghost" size="icon-sm" aria-label={`${f("Remove access")} ${person?.name ?? share.memberId}`}
            onclick={() => { draft = draft.filter(({ memberId }) => memberId !== share.memberId) }}><X {...icon} /></Button>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="text-[13px] text-muted-foreground">{f("No members have been added.")}</p>
  {/if}
</FileForm>
