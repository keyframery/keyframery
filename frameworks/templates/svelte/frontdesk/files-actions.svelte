<script lang="ts">
  import { untrack } from "svelte"

  import { Input } from "$lib/components/keyframery/input"

  import type { Folder, WorkspaceFile } from "./data"
  import FileForm from "./files-form.svelte"
  import type { FileOperation } from "./files-kit"
  import FileShare from "./files-share.svelte"
  import { useFilesText } from "./files-strings"
  import { useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { RemovalDialog } from "./settings-kit"
  import { useStore } from "./store.svelte"

  let { file, operation, onClose, onDelete }: {
    file: WorkspaceFile; operation: FileOperation; onClose: () => void; onDelete?: () => boolean | Promise<boolean>
  } = $props()
  const store = useStore()
  const t = useT()
  const f = useFilesText()
  const root = "workspace"
  let name = $state(untrack(() => file.name))
  let destination = $state(untrack(() => file.folderId ?? root))
  // The confirm dialog stays mounted for its exit after the file leaves the store.
  const removalTarget = untrack(() => ({ id: file.id, name: file.name }))
  let finishDeletion: typeof onDelete

  function deleteFile() {
    const navigateAfterDeletion = onDelete
    store.actions.deleteFile(removalTarget.id)
    finishDeletion = navigateAfterDeletion
  }

  async function closeRemoval() {
    const navigate = finishDeletion
    finishDeletion = undefined
    if (!navigate || !await navigate()) onClose()
  }

  function folderLabel(folder: Folder) {
    const label = [folder.name]
    const visited = new Set([folder.id])
    let parent = store.state.folders.find(({ id }) => id === folder.parentId)
    while (parent && !visited.has(parent.id)) {
      visited.add(parent.id)
      label.unshift(parent.name)
      const parentId = parent.parentId
      parent = store.state.folders.find(({ id }) => id === parentId)
    }
    return label.join(" / ")
  }
</script>

{#if operation === "share"}
  <FileShare {file} {onClose} />
{:else if operation === "delete"}
  <RemovalDialog waitForExit onClose={closeRemoval} removal={{
    title: f("Delete this file?"),
    description: `${removalTarget.name} · ${f("The file and its sharing settings will be removed.")}`,
    label: f("Delete file"),
    confirm: `Deletes ${removalTarget.name} from workspace storage`,
    run: deleteFile,
  }} />
{:else if operation === "rename"}
  <FileForm title={f("Rename file")} description={file.name} verb={t("Save")} {onClose}
    disabled={!name.trim() || name.trim() === file.name} onSave={() => { store.actions.renameFile(file.id, name.trim()); onClose() }}
  >
    <LabelledField label={f("File name")}><Input value={name} maxlength={200} oninput={(event) => { name = event.currentTarget.value }} /></LabelledField>
  </FileForm>
{:else}
  <FileForm title={f("Move file")} description={file.name} verb={f("Move")} {onClose} disabled={destination === (file.folderId ?? root)}
    onSave={() => { store.actions.moveFile(file.id, destination === root ? undefined : destination); onClose() }}
  >
    <LabelledField label={f("Destination")}>
      <Choice label={f("Destination")} value={destination} onChange={(value) => { destination = value }}
        options={[{ value: root, label: f("Workspace files") }, ...store.state.folders.map((folder) => ({ value: folder.id, label: folderLabel(folder) }))]} />
    </LabelledField>
  </FileForm>
{/if}
