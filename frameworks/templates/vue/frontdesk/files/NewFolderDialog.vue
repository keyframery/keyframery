<script setup lang="ts">
import { computed, ref } from "vue"

import { Input } from "@/components/keyframery/input"

import { iso, NOW, type Folder } from "../data"
import { useFilesText } from "../files-strings"
import { LabelledField } from "../kit"
import { me, useStore } from "../store"
import FileForm from "./FileForm.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ parent?: Folder }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const f = useFilesText()
const name = ref("")
const member = computed(() => me(state))

function save() {
  if (!member.value) return
  actions.createFolder({
    name: name.value.trim(), parentId: props.parent?.id, projectId: props.parent?.projectId,
    ownerId: member.value.id, createdAt: iso(Math.max(NOW, Date.now())),
  })
  emit("close")
}
</script>

<template>
  <FileForm :title="f('New folder')" :description="parent?.name ?? f('Workspace files')" :verb="f('Create folder')" :disabled="!member || !name.trim()" @close="emit('close')" @save="save">
    <LabelledField :label="f('Folder name')"><Input :value="name" :maxlength="120" @value-change="name = $event" /></LabelledField>
  </FileForm>
</template>
