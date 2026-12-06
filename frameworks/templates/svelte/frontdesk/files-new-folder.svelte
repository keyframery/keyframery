<script lang="ts">
  import { Input } from "$lib/components/keyframery/input"

  import { iso, NOW, type Folder } from "./data"
  import FileForm from "./files-form.svelte"
  import { useFilesText } from "./files-strings"
  import { LabelledField } from "./kit"
  import { me, useStore } from "./store.svelte"

  let { parent, onClose }: { parent?: Folder; onClose: () => void } = $props()
  const store = useStore()
  const f = useFilesText()
  let name = $state("")
  let member = $derived(me(store.state))

  function save() {
    if (!member || !name.trim()) return
    store.actions.createFolder({
      name: name.trim(), parentId: parent?.id, projectId: parent?.projectId, ownerId: member.id, createdAt: iso(Math.max(NOW, Date.now())),
    })
    onClose()
  }
</script>

<FileForm title={f("New folder")} description={parent?.name ?? f("Workspace files")} verb={f("Create folder")} disabled={!member || !name.trim()} {onClose} onSave={save}>
  <LabelledField label={f("Folder name")}><Input value={name} maxlength={120} oninput={(event) => { name = event.currentTarget.value }} /></LabelledField>
</FileForm>
