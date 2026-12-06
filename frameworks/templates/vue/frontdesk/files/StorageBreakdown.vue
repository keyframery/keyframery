<script setup lang="ts">
import { computed } from "vue"

import { mimeInfo } from "../files"
import { useFileSize, useFilesText, type FilesMessage } from "../files-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ items: { type: string; size: number }[] }>()
const f = useFilesText()
const size = useFileSize()
const rows = computed(() => {
  const groups = new Map<string, { label: FilesMessage; color: string; size: number }>()
  for (const file of props.items) {
    const { label, color } = mimeInfo(file.type)
    const group = groups.get(label) ?? { label, color, size: 0 }
    group.size += file.size
    groups.set(label, group)
  }
  return [...groups.values()].sort((a, b) => b.size - a.size)
})
const total = computed(() => rows.value.reduce((sum, row) => sum + row.size, 0) || 1)
</script>

<template>
  <div v-if="rows.length" class="mt-4 border-t border-border pt-3.5 max-lg:hidden">
    <div aria-hidden="true" class="mb-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
      <span v-for="row in rows" :key="row.label" class="h-full" :style="{ width: `${row.size / total * 100}%`, background: row.color }" />
    </div>
    <ul class="grid gap-2 text-xs">
      <li v-for="row in rows" :key="row.label" class="flex items-center gap-2">
        <span aria-hidden="true" class="size-2 shrink-0 rounded-full" :style="{ background: row.color }" />
        <span class="min-w-0 flex-1 truncate">{{ f(row.label) }}</span>
        <bdi class="text-muted-foreground tabular-nums">{{ size(row.size) }}</bdi>
      </li>
    </ul>
  </div>
</template>
