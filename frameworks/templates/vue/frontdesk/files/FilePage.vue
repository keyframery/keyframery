<script setup lang="ts">
import { computed, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import { ErrorPage } from "../errors"
import { folderPath, mimeInfo } from "../files"
import { FileDialogs, FileMenu, FilePreview, type FileOperation } from "../files-actions"
import { useFileSize, useFilesText } from "../files-strings"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { useRouter } from "../router"
import { can, useStore } from "../store"
import FileMark from "./FileMark.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const f = useFilesText()
const size = useFileSize()
const language = useLanguage()
const operation = ref<FileOperation | null>(null)
const file = computed(() => state.files.find((item) => item.id === props.id))
const folder = computed(() => state.folders.find(({ id }) => id === file.value?.folderId))
const owner = computed(() => state.team.find(({ id }) => id === file.value?.ownerId))
const writable = computed(() => can(state, "files:write"))
const destination = (folderId?: string) => (folderId ? folderPath(folderId) : "/files") + (router.query.get("view") === "grid" ? "?view=grid" : "")
const to = computed(() => destination(folder.value?.id))
const shares = computed(() => file.value?.sharedWith.map((share) => state.team.find(({ id }) => id === share.memberId)?.name).filter(Boolean).join(", "))
</script>

<template>
  <ErrorPage v-if="!file" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to, label: t('Go back') }">
      <template #title><bdi class="break-all">{{ file.name }}</bdi></template>
      <template #lead><FileMark :file="file" /></template>
      <template #description><bdi>{{ size(file.size) }}</bdi> · {{ f(mimeInfo(file.type).label) }}</template>
      <template v-if="writable" #actions>
        <Button @click="operation = 'share'">{{ f("Share") }}</Button>
        <FileMenu :file="file" :include-share="false" @action="operation = $event" />
      </template>
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_16rem]">
      <FilePreview :key="file.id" :file="file" />
      <Card>
        <template #render="{ props, children }"><aside v-bind="props"><component :is="children" /></aside></template>
        <CardHeader>
          <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ f("Details") }}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl class="grid gap-3 text-[13px]">
            <div><dt class="text-xs text-muted-foreground">{{ f("Owner") }}</dt><dd class="mt-1 flex items-center gap-2"><PersonAvatar :person="owner" />{{ owner?.name ?? "—" }}</dd></div>
            <div><dt class="text-xs text-muted-foreground">{{ t("Folder") }}</dt><dd><InlineLink v-if="folder" :to="to">{{ folder.name }}</InlineLink><template v-else>{{ f("Workspace files") }}</template></dd></div>
            <div><dt class="text-xs text-muted-foreground">{{ f("Modified") }}</dt><dd><bdi>{{ date(file.updatedAt, language) }}</bdi></dd></div>
            <div><dt class="text-xs text-muted-foreground">{{ f("Shared with") }}</dt><dd>{{ shares || f("No shares") }}</dd></div>
          </dl>
        </CardContent>
      </Card>
    </div>
    <FileDialogs v-if="writable && operation" :file="file" :operation="operation" @close="operation = null" @delete="(folderId) => router.navigate(destination(folderId))" />
  </div>
</template>
