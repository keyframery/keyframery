<script setup lang="ts">
import { X } from "@lucide/vue"
import { computed, ref, shallowRef } from "vue"

import { Button } from "@/components/keyframery/button"

import type { FileShare, WorkspaceFile } from "../data"
import { useFilesText } from "../files-strings"
import { useT } from "../i18n"
import { Choice, icon, LabelledField, PersonAvatar } from "../kit"
import { useStore } from "../store"
import FileForm from "./FileForm.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ file: WorkspaceFile }>()
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const f = useFilesText()
const draft = shallowRef(props.file.sharedWith)
const member = ref<string | null>(null)
const choices = computed(() => state.team
  .filter(({ id, status }) => id !== props.file.ownerId && status === "active" && !draft.value.some(({ memberId }) => id === memberId))
  .map(({ id, name }) => ({ value: id, label: name })))
const dirty = computed(() => draft.value.length !== props.file.sharedWith.length || draft.value.some((share) =>
  !props.file.sharedWith.some((current) => current.memberId === share.memberId && current.access === share.access),
))
const rows = computed(() => draft.value.map((share) => ({ share, person: state.team.find(({ id }) => id === share.memberId) })))

function addMember() {
  if (!member.value) return
  draft.value = [...draft.value, { memberId: member.value, access: "view" }]
  member.value = null
}

function changeAccess(memberId: string, access: FileShare["access"]) {
  draft.value = draft.value.map((row) => row.memberId === memberId ? { ...row, access } : row)
}

function removeAccess(memberId: string) {
  draft.value = draft.value.filter((row) => row.memberId !== memberId)
}

function save() {
  actions.shareFile(props.file.id, draft.value)
  emit("close")
}
</script>

<template>
  <FileForm
    :title="f('Share file')" :description="f('Manage access for workspace members.')" :verb="t('Save')"
    :confirm="`Changes workspace member access to ${file.name}`" :disabled="!dirty" @close="emit('close')" @save="save"
  >
    <div v-if="choices.length" class="flex min-w-0 items-end gap-2">
      <LabelledField class="flex-1" :label="f('Choose a member')">
        <Choice :label="f('Choose a member')" :value="member" :placeholder="f('Choose a member')" :options="choices" @change="member = $event" />
      </LabelledField>
      <Button type="button" :disabled="!member" @click="addMember">{{ f("Add member") }}</Button>
    </div>
    <ul v-if="rows.length" class="max-h-60 divide-y divide-border overflow-auto">
      <li v-for="{ share, person } in rows" :key="share.memberId" class="flex min-w-0 items-center gap-2 py-2 text-[13px]">
        <PersonAvatar :person="person" />
        <span class="min-w-0 flex-1 wrap-break-word">{{ person?.name ?? share.memberId }}</span>
        <Choice
          :label="`${f('Shared with')} ${person?.name ?? share.memberId}`" class="w-20 shrink-0" :value="share.access"
          :options="[{ value: 'view', label: f('View') }, { value: 'edit', label: f('Edit') }]"
          @change="(access) => changeAccess(share.memberId, access as FileShare['access'])"
        />
        <Button
          type="button" variant="ghost" size="icon-sm" :aria-label="`${f('Remove access')} ${person?.name ?? share.memberId}`"
          @click="removeAccess(share.memberId)"
        ><X v-bind="icon" /></Button>
      </li>
    </ul>
    <p v-else class="text-[13px] text-muted-foreground">{{ f("No members have been added.") }}</p>
  </FileForm>
</template>
