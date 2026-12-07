<script setup lang="ts">
import { computed, ref } from "vue"

import { Input } from "@/components/keyframery/input"

import type { Folder, WorkspaceFile } from "../data"
import type { FileOperation } from "../files-actions"
import { useFilesText } from "../files-strings"
import { useT } from "../i18n"
import { Choice, LabelledField } from "../kit"
import { RemovalDialog } from "../settings-kit"
import { useStore } from "../store"
import FileForm from "./FileForm.vue"
import ShareDialog from "./ShareDialog.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ file: WorkspaceFile; operation: FileOperation }>()
const emit = defineEmits<{ close: []; delete: [folderId: string | undefined] }>()
const { state, actions } = useStore()
const t = useT()
const f = useFilesText()
const root = "workspace"
const name = ref(props.file.name)
const destination = ref(props.file.folderId ?? root)

function folderLabel(folder: Folder) {
  const label = [folder.name]
  const visited = new Set([folder.id])
  let parent = state.folders.find(({ id }) => id === folder.parentId)
  while (parent && !visited.has(parent.id)) {
    visited.add(parent.id)
    label.unshift(parent.name)
    const parentId = parent.parentId
    parent = state.folders.find(({ id }) => id === parentId)
  }
  return label.join(" / ")
}

const choices = computed(() => [{ value: root, label: f("Workspace files") }, ...state.folders.map((folder) => ({ value: folder.id, label: folderLabel(folder) }))])
const removal = computed(() => ({
  title: f("Delete this file?"),
  description: `${props.file.name} · ${f("The file and its sharing settings will be removed.")}`,
  label: f("Delete file"),
  confirm: `Deletes ${props.file.name} from workspace storage`,
  run() {
    const { id, folderId } = props.file
    actions.deleteFile(id)
    emit("delete", folderId)
  },
}))

function rename() {
  actions.renameFile(props.file.id, name.value.trim())
  emit("close")
}

function move() {
  actions.moveFile(props.file.id, destination.value === root ? undefined : destination.value)
  emit("close")
}
</script>

<template>
  <ShareDialog v-if="operation === 'share'" :file="file" @close="emit('close')" />
  <RemovalDialog v-else-if="operation === 'delete'" :removal="removal" @close="emit('close')" />
  <FileForm
    v-else-if="operation === 'rename'" :title="f('Rename file')" :description="file.name" :verb="t('Save')"
    :disabled="!name.trim() || name.trim() === file.name" @close="emit('close')" @save="rename"
  >
    <LabelledField :label="f('File name')"><Input :value="name" :maxlength="200" @value-change="name = $event" /></LabelledField>
  </FileForm>
  <FileForm
    v-else :title="f('Move file')" :description="file.name" :verb="f('Move')"
    :disabled="destination === (file.folderId ?? root)" @close="emit('close')" @save="move"
  >
    <LabelledField :label="f('Destination')">
      <Choice :label="f('Destination')" :value="destination" :options="choices" @change="destination = $event" />
    </LabelledField>
  </FileForm>
</template>
