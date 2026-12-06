<script setup lang="ts">
import { Badge } from "@/components/keyframery/badge"

import type { MailLabel } from "../data"
import { translate, useLanguage } from "../i18n"

defineOptions({ inheritAttrs: false })
defineProps<{ label: MailLabel }>()
const language = useLanguage()
</script>

<template>
  <Badge variant="outline" class="max-w-full gap-1.5 text-[11px]">
    <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full" :style="{ backgroundColor: label.color }" />
    <span class="min-w-0 truncate">{{ translate(language, label.name) }}</span>
  </Badge>
</template>
