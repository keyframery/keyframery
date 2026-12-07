<script setup lang="ts">
import { Download, FileText, Paperclip, X } from "@lucide/vue"
import { computed, ref } from "vue"

import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/keyframery/file-input"

import type { Attachment, Task } from "../data"
import { useFileSize, useFilesText } from "../files-strings"
import { count } from "../format"
import { useLanguage } from "../i18n"
import { icon, InlineLink } from "../kit"
import { ATTACHMENT_SIZE_LIMIT, ATTACHMENTS_PER_TASK, can, localUrl, toaster, useStore } from "../store"
import { useTaskText } from "../tasks-strings"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ task: Task; writable: boolean }>()
const { state, actions } = useStore()
const taskText = useTaskText()
const fileText = useFilesText()
const language = useLanguage()
const formatFileSize = useFileSize()
const removing = ref<Attachment | null>(null)
const files = ref<File[]>([])
const uploadError = ref<string | null>(null)
const slots = computed(() => Math.max(0, ATTACHMENTS_PER_TASK - props.task.attachments.length))

function choose(value: File[]) {
  files.value = value
  uploadError.value = null
}

function attach() {
  if (!files.value.length || files.value.length > slots.value) return
  const additions = files.value.map((file) => ({ id: crypto.randomUUID(), name: file.name, type: file.type, size: file.size, url: URL.createObjectURL(file) }))
  try {
    actions.updateTask(props.task.id, { attachments: [...props.task.attachments, ...additions] })
    choose([])
  } catch (error) {
    additions.forEach((attachment) => URL.revokeObjectURL(attachment.url))
    toaster.error(error instanceof Error && error.message === "There is not enough workspace storage for this upload."
      ? fileText(error.message) : taskText("Could not attach files."))
  }
}

function remove() {
  if (!removing.value) return
  actions.removeTaskAttachment(props.task.id, removing.value.id)
  removing.value = null
}
</script>

<template>
  <ul v-if="task.attachments.length" class="divide-y divide-border rounded-xl border border-border">
    <li v-for="attachment in task.attachments" :key="attachment.id" class="flex min-w-0 items-center gap-3 px-3 py-2">
      <FileText v-bind="icon" class="shrink-0 text-muted-foreground" />
      <div class="min-w-0 flex-1">
        <InlineLink v-if="attachment.fileId && can(state, 'files:read')" class="max-w-full truncate" :to="`/files/${encodeURIComponent(attachment.fileId)}`">{{ attachment.name }}</InlineLink>
        <p v-else class="truncate font-medium" dir="auto" :title="attachment.name">{{ attachment.name }}</p>
        <p class="text-xs text-muted-foreground">{{ formatFileSize(attachment.size) }}</p>
      </div>
      <Button v-if="localUrl(attachment.url)" variant="ghost" size="icon-sm" :aria-label="taskText('Download {name}', { name: attachment.name })">
        <template #render="{ props: button, children }">
          <a v-bind="button" :href="localUrl(attachment.url)" :download="attachment.name"><component :is="children" /></a>
        </template>
        <Download v-bind="icon" />
      </Button>
      <Button v-if="writable" variant="ghost" size="icon-sm" :aria-label="taskText('Remove {name}', { name: attachment.name })" @click="removing = attachment"><X v-bind="icon" /></Button>
    </li>
  </ul>
  <p v-else class="text-muted-foreground">{{ taskText("No attachments yet") }}</p>
  <FileInput v-if="writable && slots > 0" multiple :value="files" :max-size="ATTACHMENT_SIZE_LIMIT" :max-files="slots"
    @value-change="choose" @reject="uploadError = taskText('Use files under 10 MB and attach up to 12 files per task.')">
    <FileInputDropzone class="gap-2 px-3 py-4">
      <FileInputTrigger><Paperclip v-bind="icon" /> {{ taskText("Choose files") }}</FileInputTrigger>
      <p class="text-xs text-muted-foreground">{{ taskText("Or drop files here. Up to 10 MB per file.") }}</p>
    </FileInputDropzone>
    <div v-if="files.length" class="flex min-w-0 flex-wrap items-center gap-2">
      <p class="basis-full text-xs text-muted-foreground wrap-anywhere">{{ files.map((file) => file.name).join(", ") }}</p>
      <Button variant="primary" @click="attach">{{ files.length === 1 ? taskText("Attach file") : taskText("Attach {count} files", { count: count(files.length, language) }) }}</Button>
      <Button variant="ghost" @click="choose([])">{{ taskText("Clear") }}</Button>
    </div>
    <p v-if="uploadError" role="alert" class="text-xs text-destructive">{{ uploadError }}</p>
  </FileInput>
  <AlertDialog :open="removing !== null" @open-change="(open: boolean) => { if (!open) removing = null }">
    <AlertDialogBackdrop />
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{{ taskText("Remove attachment?") }}</AlertDialogTitle>
        <AlertDialogDescription>{{ taskText("{name} will be removed from this task.", { name: removing?.name ?? "" }) }}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogClose>{{ taskText("Cancel") }}</AlertDialogClose>
        <Button variant="destructive" data-agent-confirm="Remove this attachment from the task" @click="remove">{{ taskText("Remove attachment") }}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
