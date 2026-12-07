<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from "vue"

import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/keyframery/file-input"
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/keyframery/progress"

import type { Folder } from "../data"
import { useFileSize, useFilesText } from "../files-strings"
import { localeForLanguage } from "../format"
import { useT } from "../i18n"
import { FILE_SIZE_LIMIT, useStore } from "../store"
import FileForm from "./FileForm.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ folder?: Folder; available: number }>()
const emit = defineEmits<{ close: [] }>()
const { actions } = useStore()
const t = useT()
const f = useFilesText()
const size = useFileSize()
const files = shallowRef<File[]>([])
const error = ref("")
const progress = ref<number | null>(null)
const pending = computed(() => progress.value !== null)
const totalBytes = computed(() => files.value.reduce((total, file) => total + file.size, 0))
const tooLarge = computed(() => totalBytes.value > Math.max(props.available, 0))
let mounted = true
onBeforeUnmount(() => { mounted = false })

/* One store write per file. Its bytes stay in a browser object URL. */
async function upload() {
  if (pending.value || tooLarge.value || !files.value.length) return
  const total = totalBytes.value
  error.value = ""
  progress.value = 0
  let uploaded = 0
  try {
    for (const file of files.value) {
      if (!mounted) return
      const url = URL.createObjectURL(file)
      try {
        actions.uploadFile({ name: file.name, type: file.type, size: file.size, folderId: props.folder?.id, url })
      } catch (error) {
        URL.revokeObjectURL(url)
        throw error
      }
      uploaded += file.size
      files.value = files.value.filter((candidate) => candidate !== file)
      progress.value = total ? uploaded / total * 100 : 100
      await new Promise((resolve) => requestAnimationFrame(resolve))
    }
    if (mounted) emit("close")
  } catch (failure) {
    if (!mounted) return
    const message = failure instanceof Error ? failure.message : ""
    error.value = message === "There is not enough workspace storage for this upload." ? f(message) : f("Could not read the file. Try again.")
  } finally {
    if (mounted) progress.value = null
  }
}

function select(next: readonly File[]) {
  files.value = [...next]
  error.value = ""
}
</script>

<template>
  <FileForm
    :title="f('Upload files')" :description="folder?.name ?? f('Workspace files')" :verb="f('Upload')"
    :disabled="!files.length || tooLarge" :pending="pending" @close="emit('close')" @save="upload"
  >
    <FileInput
      multiple name="workspace-files" :max-size="FILE_SIZE_LIMIT" :value="files" :disabled="pending" @value-change="select"
      @reject="error = f('Some files could not be added. Choose files up to 25 MB each.')"
    >
      <FileInputDropzone>
        <FileInputDropzoneIcon />
        <p class="font-medium">{{ f("Drop files here") }}</p>
        <p class="mb-2 text-xs text-muted-foreground">{{ f("Up to 25 MB per file.") }}</p>
        <FileInputTrigger>{{ t("Browse files") }}</FileInputTrigger>
      </FileInputDropzone>
      <FileInputList :aria-label="f('Selected files')" class="max-h-40 overflow-auto">
        <FileInputItem v-slot="{ state: { file } }">
          <bdi class="min-w-0 flex-1 truncate font-medium">{{ file.name }}</bdi>
          <bdi class="text-xs text-muted-foreground">{{ size(file.size) }}</bdi>
          <FileInputItemRemove :aria-label="t('Remove file')" />
        </FileInputItem>
      </FileInputList>
    </FileInput>
    <Progress v-if="progress !== null" :value="progress" :locale="localeForLanguage(t.language)" class="[--progress-fill:var(--chart-1)]">
      <ProgressLabel>{{ f("Uploading") }}</ProgressLabel><ProgressValue /><ProgressTrack><ProgressIndicator /></ProgressTrack>
    </Progress>
    <p v-if="tooLarge || error" role="alert" class="text-sm text-destructive">{{ tooLarge ? f("There is not enough workspace storage for this upload.") : error }}</p>
  </FileForm>
</template>
