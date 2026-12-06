<script setup lang="ts">
import { Paperclip } from "@lucide/vue"
import { ref } from "vue"

import { FileInput, FileInputDropzone, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/keyframery/file-input"

import { useFileSize } from "../files-strings"
import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ files: File[]; compact?: boolean; maxFiles?: number }>(), { maxFiles: 5 })
const emit = defineEmits<{ change: [files: File[]] }>()
const t = useT()
const size = useFileSize()
const error = ref(false)

function choose(files: readonly File[]) {
  emit("change", [...files])
  error.value = false
}
</script>

<template>
  <FileInput
    name="attachments"
    multiple
    :value="files"
    :max-files="maxFiles"
    :max-size="2 * 1024 * 1024"
    class="min-w-0 min-h-0 gap-2"
    @value-change="choose"
    @reject="error = true"
  >
    <FileInputDropzone :class="compact ? 'flex-row justify-start gap-2 px-2 py-1.5 [--file-input-radius:9px]' : 'flex-row justify-between gap-2 px-3 py-2.5'">
      <span :class="compact ? 'sr-only' : 'text-xs text-muted-foreground'">{{ t("Drop files here or browse") }}</span>
      <FileInputTrigger class="h-7 max-w-full"><Paperclip v-bind="icon" />{{ t("Add files") }}</FileInputTrigger>
    </FileInputDropzone>
    <FileInputList v-if="files.length" :aria-label="t('Add files')" class="max-h-32 overflow-auto">
      <FileInputItem v-slot="{ state: { file } }">
        <Paperclip v-bind="icon" class="shrink-0 text-muted-foreground" />
        <span class="min-w-0 flex-1 truncate text-xs" dir="auto">{{ file.name }}</span>
        <bdi class="shrink-0 text-xs text-muted-foreground">{{ size(file.size) }}</bdi>
        <FileInputItemRemove :aria-label="`${t('Remove file')}: ${file.name}`" />
      </FileInputItem>
    </FileInputList>
    <p v-if="error" role="alert" class="text-xs text-destructive">{{ t("Choose up to 5 files, 2 MB each.") }}</p>
  </FileInput>
</template>
