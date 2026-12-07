<script setup lang="ts">
import { FolderClosed, FolderPlus, LayoutGrid, List, Search, Upload } from "@lucide/vue"
import { computed, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/keyframery/progress"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { ErrorPage } from "../errors"
import { filePath, folderPath, type FileRow } from "../files"
import { FileDialogs, FileMenu, NewFolderDialog, UploadDialog, type FileOperation } from "../files-actions"
import { useFileSize, useFilesText } from "../files-strings"
import { localeForLanguage } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, storageQuota, storageUsed, storedItems, useStore } from "../store"
import FileMark from "./FileMark.vue"
import FileTable from "./FileTable.vue"
import StorageBreakdown from "./StorageBreakdown.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ folderId?: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const f = useFilesText()
const language = useLanguage()
const size = useFileSize()
const display = computed(() => router.query.get("view") === "grid" ? "grid" : "list")
const writable = computed(() => can(state, "files:write"))
const folder = computed(() => state.folders.find(({ id }) => id === props.folderId))
const search = ref("")
const dialog = ref<"folder" | "upload" | null>(null)
const selected = ref<{ id: string; operation: FileOperation } | null>(null)

const query = computed(() => search.value.trim().toLocaleLowerCase())
const matches = (name: string) => name.toLocaleLowerCase().includes(query.value)
const rows = computed<FileRow[]>(() => {
  const folders = state.folders.filter((item) => item.parentId === props.folderId && matches(item.name))
  const files = state.files.filter((item) => (!props.folderId || item.folderId === props.folderId) && matches(item.name))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  return [
    ...folders.map((item) => ({ kind: "folder" as const, item })),
    ...files.map((item) => ({ kind: "file" as const, item })),
  ]
})
const selectedFile = computed(() => selected.value && state.files.find(({ id }) => id === selected.value?.id))
const used = computed(() => storageUsed(state))
const quota = computed(() => storageQuota(state))
const usagePercent = computed(() => {
  const ratio = quota.value ? used.value / quota.value : 0
  const percent = new Intl.NumberFormat(localeForLanguage(language.value), { style: "percent" })
  if (ratio > 0 && ratio < 0.01) return `<${percent.format(0.01)}`
  return percent.format(Math.floor(ratio * 100) / 100)
})
const withView = (path: string) => display.value === "grid" ? `${path}?view=grid` : path
const rowPath = (row: FileRow) => withView(row.kind === "folder" ? folderPath(row.item.id) : filePath(row.item.id))
const manage = (id: string, operation: FileOperation) => { selected.value = { id, operation } }
</script>

<template>
  <ErrorPage v-if="folderId && !folder" code="404" />
  <div v-else :class="pageStack">
    <PageHeader
      :description="folder ? undefined : f('Browse, organize and share workspace files.')"
      :back="folder ? { to: withView(folder.parentId ? folderPath(folder.parentId) : '/files'), label: t('Go back') } : undefined"
    >
      <template #title><bdi v-if="folder" class="break-all">{{ folder.name }}</bdi><template v-else>{{ t("Files") }}</template></template>
      <template v-if="writable" #actions>
        <Button @click="dialog = 'folder'"><FolderPlus v-bind="icon" />{{ f("New folder") }}</Button>
        <Button variant="primary" @click="dialog = 'upload'"><Upload v-bind="icon" />{{ f("Upload files") }}</Button>
      </template>
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_15rem]">
      <div class="flex min-w-0 flex-col gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="relative min-w-0 flex-1 sm:max-w-72">
            <Search v-bind="icon" class="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input type="search" :aria-label="f('Search files and folders')" :placeholder="f('Search files and folders')" class="w-full ps-8" :value="search" @value-change="search = $event" />
          </div>
          <SegmentedControl :aria-label="f('File view')" :value="display" @value-change="(value: unknown) => router.setQuery({ view: value === 'grid' ? 'grid' : null })">
            <SegmentedControlItem :aria-label="f('List')" value="list"><List v-bind="icon" /></SegmentedControlItem>
            <SegmentedControlItem :aria-label="f('Grid')" value="grid"><LayoutGrid v-bind="icon" /></SegmentedControlItem>
          </SegmentedControl>
        </div>
        <Card v-if="!rows.length">
          <Empty class="min-h-52">
            <EmptyHeader>
              <EmptyMedia variant="icon"><FolderClosed v-bind="icon" /></EmptyMedia>
              <EmptyTitle>{{ query ? f("No matching files or folders") : f("This folder is empty") }}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        </Card>
        <FileTable
          v-else-if="display === 'list'" :rows="rows" :label="folder?.name ?? f('All files')"
          :row-path="rowPath" :writable="writable" :show-location="!folder" @manage="manage"
        />
        <ul v-else class="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 xl:grid-cols-3">
          <li v-for="row in rows" :key="row.item.id" class="min-w-0">
            <Card class="relative h-full gap-2 p-3.5">
              <div class="flex items-center justify-between gap-2">
                <FileMark :file="row.kind === 'file' ? row.item : undefined" />
                <div v-if="writable && row.kind === 'file'" class="relative z-[1]">
                  <FileMenu :file="row.item" @action="(operation) => manage(row.item.id, operation)" />
                </div>
              </div>
              <Button variant="ghost" class="h-auto min-w-0 justify-start rounded-sm bg-none! p-0 text-start shadow-none! [&_[data-slot=button-label]]:min-w-0 after:absolute after:inset-0">
                <template #render="{ props, children }">
                  <a v-bind="mergeProps(props, linkProps(router, rowPath(row)))"><component :is="children" /></a>
                </template>
                <bdi class="min-w-0 truncate">{{ row.item.name }}</bdi>
              </Button>
              <span class="text-xs text-muted-foreground"><bdi v-if="row.kind === 'file'">{{ size(row.item.size) }}</bdi><template v-else>{{ t("Folder") }}</template></span>
            </Card>
          </li>
        </ul>
      </div>
      <Card class="gap-3 max-lg:row-start-1">
        <template #render="{ props, children }"><aside v-bind="props"><component :is="children" /></aside></template>
        <CardContent>
          <Progress :value="Math.min(used, quota)" :max="quota" :locale="localeForLanguage(language)" class="[--progress-fill:var(--chart-1)]">
            <ProgressLabel>{{ f("Storage") }}</ProgressLabel>
            <ProgressValue><bdi dir="ltr">{{ usagePercent }}</bdi></ProgressValue>
            <ProgressTrack><ProgressIndicator /></ProgressTrack>
          </Progress>
          <p class="mt-2.5 text-xs text-muted-foreground">
            <template v-for="(part, index) in f('{used} of {total} used').split(/(\{used\}|\{total\})/)" :key="index">
              <bdi v-if="part === '{used}' || part === '{total}'">{{ size(part === "{used}" ? used : quota) }}</bdi><template v-else>{{ part }}</template>
            </template>
          </p>
          <StorageBreakdown :items="storedItems(state)" />
        </CardContent>
      </Card>
    </div>
    <NewFolderDialog v-if="writable && dialog === 'folder'" :parent="folder" @close="dialog = null" />
    <UploadDialog v-if="writable && dialog === 'upload'" :folder="folder" :available="quota - used" @close="dialog = null" />
    <FileDialogs v-if="writable && selected && selectedFile" :key="selectedFile.id" :file="selectedFile" :operation="selected.operation" @close="selected = null" />
  </div>
</template>
