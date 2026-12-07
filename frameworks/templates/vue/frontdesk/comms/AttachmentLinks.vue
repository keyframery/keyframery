<script setup lang="ts">
import { Download, Paperclip } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"

import type { Attachment } from "../data"
import { useFileSize } from "../files-strings"
import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ files: Attachment[] }>()
const t = useT()
const size = useFileSize()

const canDownload = (url?: string) => !!url && /^(data:|blob:)/i.test(url)
</script>

<template>
  <ul v-if="files.length" class="flex flex-wrap gap-2">
    <li v-for="file in files" :key="file.id" class="min-w-0 max-w-full">
      <Button v-if="canDownload(file.url)" size="sm" class="max-w-full gap-2 px-2.5" :aria-label="`${t('Download file')}: ${file.name}`">
        <template #render="{ props, children }">
          <a v-bind="props" :href="file.url" :download="file.name"><component :is="children" /></a>
        </template>
        <Download v-bind="icon" /><span class="truncate" dir="auto">{{ file.name }}</span><bdi class="shrink-0 text-xs text-muted-foreground">{{ size(file.size) }}</bdi>
      </Button>
      <span v-else class="inline-flex max-w-full items-center gap-2 text-xs text-muted-foreground">
        <Paperclip v-bind="icon" /><span class="truncate" dir="auto">{{ file.name }}</span><bdi>{{ size(file.size) }}</bdi>
      </span>
    </li>
  </ul>
</template>
