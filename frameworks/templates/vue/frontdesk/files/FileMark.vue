<script setup lang="ts">
import { FolderClosed } from "@lucide/vue"
import { computed } from "vue"

import type { WorkspaceFile } from "../data"
import { mimeInfo } from "../files"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ file?: WorkspaceFile }>()
const mark = computed(() => props.file ? mimeInfo(props.file.type) : { glyph: FolderClosed, color: "var(--chart-4)" })
</script>

<template>
  <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--file-color)_12%,transparent)] text-[color:var(--file-color)]" :style="{ '--file-color': mark.color }">
    <component :is="mark.glyph" v-bind="icon" />
  </span>
</template>
