<script setup lang="ts">
import { computed } from "vue"

import { bytes, kindOf, KINDS } from "../dashboard-files"
import { RecordLink } from "../dashboard-widgets"
import type { Member, WorkspaceFile } from "../data"
import { useLanguage } from "../i18n"
import { icon, PeopleStack } from "../kit"

const props = defineProps<{
  files: WorkspaceFile[]
  people?: (file: WorkspaceFile) => (Pick<Member, "id" | "name" | "avatar"> | undefined)[]
}>()
defineSlots<{ detail(props: { file: WorkspaceFile }): unknown }>()
const language = useLanguage()
const rows = computed(() => props.files.map((file) => ({
  file, kind: KINDS.find((kind) => kind.id === kindOf(file))!.icon, people: props.people?.(file).filter((person) => person !== undefined) ?? [],
})))
</script>

<template>
  <ul class="divide-y divide-border">
    <li v-for="{ file, kind, people: avatars } in rows" :key="file.id" class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <span aria-hidden="true" class="grid size-8 shrink-0 place-items-center rounded-[8px] bg-muted"><component :is="kind" v-bind="icon" /></span>
      <div class="min-w-0 flex-1">
        <RecordLink :to="`/files/${encodeURIComponent(file.id)}`">{{ file.name }}</RecordLink>
        <p class="truncate text-[12px] text-muted-foreground"><slot name="detail" :file="file" /></p>
      </div>
      <PeopleStack v-if="avatars.length" :people="avatars" />
      <bdi v-else class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ bytes(language, file.size) }}</bdi>
    </li>
  </ul>
</template>
