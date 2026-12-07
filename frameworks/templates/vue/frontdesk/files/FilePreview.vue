<script setup lang="ts">
import { Download, FileText } from "@lucide/vue"
import { computed, mergeProps, onMounted, ref, watch } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"

import type { WorkspaceFile } from "../data"
import { useFilesText } from "../files-strings"
import { useT } from "../i18n"
import { icon } from "../kit"
import { localUrl } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ file: WorkspaceFile }>()
const raster = new Set(["image/png", "image/jpeg", "image/gif", "image/webp", "image/avif", "image/bmp"])
const text = new Set(["text/plain", "text/csv", "text/markdown", "application/json"])
const f = useFilesText()
const t = useT()
const url = computed(() => localUrl(props.file.url))
const isText = computed(() => text.has(props.file.type))
const preview = ref<string | null>()
const failed = ref(false)

onMounted(() => {
  watch([url, isText], ([href, readable], _, onCleanup) => {
    preview.value = undefined
    failed.value = false
    if (!href || !readable) return
    const request = new AbortController()
    onCleanup(() => request.abort())
    void fetch(href, { signal: request.signal }).then((response) => response.blob())
      .then((blob) => blob.slice(0, 64_000).text())
      .then(
        (value) => { if (!request.signal.aborted) preview.value = value },
        () => { if (!request.signal.aborted) preview.value = null },
      )
  }, { immediate: true })
})
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader class="flex flex-wrap items-center justify-between gap-2">
      <CardTitle><template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>{{ f("Preview") }}</CardTitle>
      <Button v-if="url" size="sm">
        <template #render="{ props, children }"><a v-bind="mergeProps(props, { href: url, download: file.name })"><component :is="children" /></a></template>
        <Download v-bind="icon" />{{ f("Download") }}
      </Button>
    </CardHeader>
    <CardContent class="min-w-0">
      <template v-if="url && !failed && isText && preview !== null">
        <p v-if="preview === undefined" role="status" class="p-5 text-sm text-muted-foreground">{{ t("Reading file…") }}</p>
        <pre v-else class="min-h-72 overflow-auto rounded-lg bg-muted/45 p-4 text-left font-mono text-[13px] leading-6 [tab-size:2]" dir="auto">{{ preview }}</pre>
      </template>
      <img
        v-else-if="url && !failed && raster.has(file.type)" :src="url" :alt="file.name" width="960" height="540"
        class="max-h-[60svh] w-full rounded-lg bg-muted/45 object-contain" @error="failed = true"
      />
      <video
        v-else-if="url && !failed && file.type.startsWith('video/')" :src="url" :aria-label="file.name" controls preload="metadata"
        class="aspect-video w-full rounded-lg bg-muted/45 object-contain" @error="failed = true"
      />
      <audio v-else-if="url && !failed && file.type.startsWith('audio/')" :src="url" :aria-label="file.name" controls preload="metadata" class="w-full" @error="failed = true" />
      <Empty v-else class="min-h-64">
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText v-bind="icon" /></EmptyMedia>
          <EmptyTitle>{{ f("Preview is unavailable for this file.") }}</EmptyTitle>
          <EmptyDescription v-if="!url">{{ f("This sample file contains metadata only.") }}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    </CardContent>
  </Card>
</template>
