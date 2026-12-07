<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/keyframery/dialog"
import { FileInput, FileInputDropzone, FileInputDropzoneIcon, FileInputItem, FileInputItemRemove, FileInputList, FileInputTrigger } from "@/components/keyframery/file-input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { count } from "../format"
import { useT } from "../i18n"
import { downloadText, icon } from "../kit"
import { readMemberCsv } from "../settings-csv"
import { useStore } from "../store"
import { availableSeats, memberCsvTemplate, roleOptions, rowIssues, validateCsv } from "./team"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ close: [] }>()
const { state, actions } = useStore()
const t = useT()
const files = ref<File[]>([])
const loaded = ref<{ file: File; parsed: ReturnType<typeof readMemberCsv> | null } | null>(null)
const fileError = ref("")
const actionError = ref("")
const file = computed(() => files.value[0])
watch(file, (next, _, onCleanup) => {
  if (!next) return
  let active = true
  next.text().then(
    (content) => { if (active) loaded.value = { file: next, parsed: readMemberCsv(content) } },
    () => { if (active) loaded.value = { file: next, parsed: null } },
  )
  onCleanup(() => { active = false })
})

const parsed = computed(() => loaded.value?.file === file.value ? loaded.value?.parsed : undefined)
const preview = computed(() => parsed.value ? validateCsv(parsed.value, state) : null)
const options = computed(() => roleOptions(state))
const ready = computed(() => !!preview.value?.validHeader && preview.value.malformedRow === undefined && preview.value.errors.length === 0 && preview.value.rows.length > 0 && preview.value.rows.length <= availableSeats(state))
const error = computed(() => {
  const p = preview.value
  return fileError.value || (parsed.value === null ? t("This file could not be read.")
    : p?.malformedRow ? t("Row {row} has an invalid quoted field.").replace("{row}", count(p.malformedRow, t.language))
    : p && !p.validHeader ? t("Include an email column and use unique column headers.")
    : p && !p.rows.length && !p.errors.length ? t("Add at least one member below the header.")
    : p && p.rows.length > availableSeats(state) ? t("Your plan does not have enough seats for this import.")
    : "")
})

function submit() {
  if (!ready.value || !preview.value) return
  try {
    actions.importMembers(preview.value.rows)
    emit("close")
  } catch {
    actionError.value = t("The import could not be completed. Review the file and try again.")
  }
}
function choose(next: File[]) {
  files.value = next
  fileError.value = ""
  actionError.value = ""
}
function reject(rejected: { reasons: readonly string[] }[]) {
  files.value = []
  fileError.value = rejected.some(({ reasons }) => reasons.includes("file-too-large"))
    ? t("Choose a CSV file no larger than 1 MB.")
    : t("Choose a CSV file.")
}
</script>

<template>
  <Dialog :open="true" @open-change="(next: boolean) => !next && emit('close')">
    <DialogBackdrop />
    <DialogContent class="[--dialog-width:580px]">
      <form novalidate class="flex flex-col gap-4" @submit.prevent="submit">
        <DialogHeader>
          <DialogTitle>{{ t("Import members") }}</DialogTitle>
          <DialogDescription>{{ t("Upload a CSV with email, name and role columns. Only email is required.") }}</DialogDescription>
        </DialogHeader>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="text-muted-foreground">{{ t("Rows without a role are invited as members.") }}</span>
          <Button size="sm" variant="ghost" @click="downloadText('larkspur-member-template.csv', memberCsvTemplate)">
            <Download v-bind="icon" />
            {{ t("Download template") }}
          </Button>
        </div>
        <FileInput name="members-csv" :accept="['.csv', 'text/csv']" :max-size="1_000_000" :value="files" @value-change="choose" @reject="reject">
          <FileInputDropzone>
            <FileInputDropzoneIcon />
            <p class="font-medium text-foreground">{{ t("Drop your CSV here") }}</p>
            <FileInputTrigger>{{ t("Browse files") }}</FileInputTrigger>
          </FileInputDropzone>
          <FileInputList :aria-label="t('Selected file')">
            <FileInputItem v-slot="{ state: { file: selected } }">
              <span class="min-w-0 flex-1 truncate text-[13px] font-medium">{{ selected.name }}</span>
              <FileInputItemRemove :aria-label="t('Remove file')" />
            </FileInputItem>
          </FileInputList>
        </FileInput>
        <p v-if="file && parsed === undefined" role="status" class="text-xs text-muted-foreground">{{ t("Reading file…") }}</p>
        <p v-if="error" role="alert" class="text-[13px] text-destructive">{{ error }}</p>
        <div v-if="preview?.errors.length" role="alert" class="rounded-[9px] border border-destructive/30 px-3 py-2 text-[13px]">
          <p class="font-medium text-destructive">{{ t("Fix these rows and upload the file again.") }}</p>
          <ul class="mt-1.5 max-h-28 space-y-1 overflow-y-auto text-xs text-muted-foreground">
            <li v-for="{ row, issue } in preview.errors" :key="row">{{ t("Row {row}").replace("{row}", count(row, t.language)) }} · {{ t(rowIssues[issue]) }}</li>
          </ul>
        </div>
        <div v-if="preview?.rows.length" class="min-w-0">
          <p class="mb-1.5 text-[13px] font-medium">
            {{ preview.rows.length === 1 ? t("Preview · {count} valid row").replace("{count}", count(1, t.language)) : t("Preview · {count} valid rows").replace("{count}", count(preview.rows.length, t.language)) }}
          </p>
          <div class="max-h-44 overflow-auto rounded-[9px] border border-border">
            <Table :aria-label="t('Import preview')" class="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead class="text-start"><span class="sm:hidden">{{ t("Person") }}</span><span class="hidden sm:inline">{{ t("Email") }}</span></TableHead>
                  <TableHead class="hidden text-start sm:table-cell">{{ t("Name") }}</TableHead>
                  <TableHead class="text-start">{{ t("Role") }}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="{ email, name, role } in preview.rows" :key="email">
                  <TableCell class="whitespace-normal">
                    <span v-if="name" class="block font-medium sm:hidden">{{ name }}</span>
                    <bdi class="break-all">{{ email }}</bdi>
                  </TableCell>
                  <TableCell class="hidden sm:table-cell">{{ name || "—" }}</TableCell>
                  <TableCell>{{ options.find(({ value }) => value === role)?.label ?? role }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </div>
        <p v-if="actionError" role="alert" class="text-[13px] text-destructive">{{ actionError }}</p>
        <DialogFooter>
          <DialogClose>{{ t("Cancel") }}</DialogClose>
          <Button type="submit" variant="primary" :disabled="!ready" :data-agent-confirm="`Invites ${preview?.rows.length ?? 0} members from ${file?.name ?? 'the CSV'}`">{{ t("Import members") }}</Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
