<script setup lang="ts">
import { computed } from "vue"

import { Card } from "@/components/keyframery/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import { folderPath, mimeInfo, type FileRow } from "../files"
import { FileMenu, type FileOperation } from "../files-actions"
import { useFileSize, useFilesText } from "../files-strings"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { InlineLink } from "../kit"
import { useStore } from "../store"
import FileMark from "./FileMark.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ rows: FileRow[]; label: string; rowPath: (row: FileRow) => string; writable: boolean; showLocation: boolean }>()
const emit = defineEmits<{ manage: [id: string, operation: FileOperation] }>()
const { state } = useStore()
const t = useT()
const f = useFilesText()
const size = useFileSize()
const language = useLanguage()
const entries = computed(() => props.rows.map((row) => {
  const file = row.kind === "file" ? row.item : undefined
  const parentId = row.kind === "file" ? row.item.folderId : row.item.parentId
  const parent = props.showLocation && parentId ? state.folders.find(({ id }) => id === parentId) : undefined
  return { row, file, parent }
}))
</script>

<template>
  <Card class="gap-0 p-0">
    <Table :aria-label="label" class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)]">
      <TableHeader>
        <TableRow>
          <TableHead class="ps-3 text-start sm:ps-4">{{ f("File name") }}</TableHead>
          <TableHead class="hidden w-28 text-start sm:table-cell">{{ f("Type") }}</TableHead>
          <TableHead class="hidden w-28 text-start md:table-cell">{{ f("Modified") }}</TableHead>
          <TableHead class="w-[4.5rem] text-end sm:w-24">{{ f("Size") }}</TableHead>
          <TableHead v-if="writable" class="w-10"><span class="sr-only">{{ f("File actions") }}</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow v-for="{ row, file, parent } in entries" :key="row.item.id">
          <TableCell class="ps-3 sm:ps-4">
            <div class="flex min-w-0 items-center gap-2.5">
              <FileMark :file="file" />
              <div class="grid min-w-0">
                <InlineLink :to="rowPath(row)" class="w-fit min-w-0 max-w-full [&_[data-slot=button-label]]:min-w-0" :label="row.item.name">
                  <bdi class="min-w-0 truncate">{{ row.item.name }}</bdi>
                </InlineLink>
                <InlineLink v-if="parent" :to="folderPath(parent.id)" class="w-fit min-w-0 max-w-full py-0 text-xs font-normal text-muted-foreground [&_[data-slot=button-label]]:min-w-0">
                  <bdi class="min-w-0 truncate">{{ parent.name }}</bdi>
                </InlineLink>
              </div>
            </div>
          </TableCell>
          <TableCell class="hidden text-muted-foreground sm:table-cell">{{ file ? f(mimeInfo(file.type).label) : t("Folder") }}</TableCell>
          <TableCell class="hidden text-xs text-muted-foreground md:table-cell"><bdi>{{ date(file?.updatedAt ?? row.item.createdAt, language) }}</bdi></TableCell>
          <TableCell class="text-end text-xs text-muted-foreground"><bdi>{{ file ? size(file.size) : "—" }}</bdi></TableCell>
          <TableCell v-if="writable" class="px-1 text-end">
            <FileMenu v-if="file" :file="file" @action="(operation) => emit('manage', file!.id, operation)" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  </Card>
</template>
