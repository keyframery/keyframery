<script setup lang="ts">
import { computed } from "vue"

import { ErrorPage } from "../errors"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { PageHeader, pageStack } from "../kit"
import { can, useStore } from "../store"
import NoteEditor from "./NoteEditor.vue"
import NoteTitleDialog from "./NoteTitleDialog.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state, actions } = useStore()
const language = useLanguage()
const t = useT()
const note = computed(() => state.notes.find((row) => row.id === props.id))
const author = computed(() => state.team.find((member) => member.id === note.value?.authorId))
const writable = computed(() => can(state, "notes:write"))
</script>

<template>
  <ErrorPage v-if="!note" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: '/notes', label: t('Back to notes') }">
      <template #title><bdi class="[overflow-wrap:anywhere]">{{ note.title }}</bdi></template>
      <template #description>
        <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
          <template v-if="author"><bdi>{{ author.name }}</bdi><span aria-hidden="true">·</span></template>
          <span>{{ t("Updated") }} <time :datetime="note.updatedAt">{{ date(note.updatedAt, language) }}</time></span>
        </span>
      </template>
      <template v-if="writable" #actions>
        <NoteTitleDialog :note="note" :on-save="(title) => actions.updateNote(id, { title })" />
      </template>
    </PageHeader>
    <NoteEditor :note="note" :writable="writable" />
  </div>
</template>
