<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed, shallowRef, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import {
  FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger,
} from "@/components/keyframery/file-input"

import { useDashboardFormat } from "../dashboard-widgets"
import { counted, fill } from "../format"
import { useT, type Message } from "../i18n"
import { downloadText, icon } from "../kit"
import { useStore } from "../store"
import { readContacts, type ContactRow } from "./onboarding"

const emit = defineEmits<{ rows: [rows: ContactRow[] | null] }>()
const { state } = useStore()
const t = useT()
const format = useDashboardFormat()
const files = shallowRef<File[]>([])
const preview = shallowRef<ReturnType<typeof readContacts> | null>(null)
const unreadable = ref(false)
const fileError = ref("")
const MAX_CSV_BYTES = 1_000_000
const CONTACT_TEMPLATE = "name,email,title,phone\r\nRuth Hale,ruth.hale@birchline.example,Practice director,+1 207 555 0110\r\n"

watch(() => files.value[0], (file, _, cleanup) => {
  preview.value = null
  unreadable.value = false
  emit("rows", null)
  if (!file) return
  let active = true
  cleanup(() => { active = false })
  file.text().then((content) => {
    if (!active) return
    const next = readContacts(content, state)
    preview.value = next
    emit("rows", next.rows.length && !next.problem ? next.rows : null)
  }, () => { if (active) unreadable.value = true })
})
const problem = computed(() => {
  if (fileError.value) return fileError.value
  if (unreadable.value) return t("This file could not be read.")
  const error = preview.value?.problem
  return error ? fill(t(error.message as Message), { row: error.row === undefined ? "" : format.number(error.row) }) : ""
})
function select(next: File[]) {
  if (next[0] && next[0].size > MAX_CSV_BYTES) {
    files.value = []
    fileError.value = t("This file is over 1 MB. Split it into smaller files.")
  } else {
    files.value = next
    fileError.value = ""
  }
}
function reject() {
  files.value = []
  fileError.value = t("Choose a CSV file.")
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2 text-[12px]">
      <span class="text-muted-foreground">{{ t("Columns: name and email, plus title and phone if you have them.") }}</span>
      <Button type="button" size="sm" variant="ghost" @click="downloadText('larkspur-contacts-template.csv', CONTACT_TEMPLATE)"><Download v-bind="icon" />{{ t("Download template") }}</Button>
    </div>
    <FileInput name="contacts-csv" :accept="['.csv', 'text/csv']" :value="files" @value-change="select" @reject="reject">
      <FileInputDropzone>
        <FileInputDropzoneIcon />
        <p class="font-medium text-foreground">{{ t("Drop your CSV here") }}</p>
        <FileInputTrigger>{{ t("Browse files") }}</FileInputTrigger>
      </FileInputDropzone>
      <FileInputList :aria-label="t('Selected file')">
        <FileInputItem v-slot="{ state: item }">
          <span class="min-w-0 flex-1 truncate text-[13px] font-medium">{{ item.file.name }}</span>
          <FileInputItemRemove :aria-label="t('Remove file')" />
        </FileInputItem>
      </FileInputList>
    </FileInput>
    <p v-if="problem" role="alert" class="text-[13px] text-destructive">{{ problem }}</p>
    <div v-if="preview && !preview.problem" class="flex flex-col gap-2">
      <p class="text-[13px]" role="status">
        {{ counted(t, preview.rows.length, "{count} contact ready to import", "{count} contacts ready to import") }}
        <span v-if="preview.skipped" class="text-muted-foreground"> · {{ counted(t, preview.skipped, "{count} row skipped (missing or repeated email)", "{count} rows skipped (missing or repeated email)") }}</span>
      </p>
      <div v-if="preview.rows.length" class="overflow-x-auto rounded-[10px] shadow-[inset_0_0_0_1px_var(--border)]">
        <table class="w-full text-start text-[13px]">
          <caption class="sr-only">{{ t("First rows of the import") }}</caption>
          <thead class="text-[12px] text-muted-foreground">
            <tr class="border-b border-border">
              <th scope="col" class="px-3 py-2 text-start font-medium">{{ t("Name") }}</th>
              <th scope="col" class="px-3 py-2 text-start font-medium">{{ t("Email") }}</th>
              <th scope="col" class="px-3 py-2 text-start font-medium max-sm:hidden">{{ t("Title") }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in preview.rows.slice(0, 5)" :key="row.email" class="border-b border-border last:border-0">
              <td class="px-3 py-2 font-medium" dir="auto">{{ row.name }}</td>
              <td class="px-3 py-2"><bdi>{{ row.email }}</bdi></td>
              <td class="px-3 py-2 text-muted-foreground max-sm:hidden" dir="auto">{{ row.title || "—" }}</td>
            </tr>
          </tbody>
        </table>
        <p v-if="preview.rows.length > 5" class="border-t border-border px-3 py-2 text-[12px] text-muted-foreground">{{ fill(t("And {count} more"), { count: format.number(preview.rows.length - 5) }) }}</p>
      </div>
    </div>
  </div>
</template>
