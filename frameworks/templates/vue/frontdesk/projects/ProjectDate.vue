<script setup lang="ts">
import { computed } from "vue"

import { localeForLanguage } from "../format"
import { useLanguage } from "../i18n"

defineOptions({ inheritAttrs: false })
defineProps<{ value: string }>()
const language = useLanguage()
const format = computed(() => new Intl.DateTimeFormat(localeForLanguage(language.value), { dateStyle: "medium", timeZone: "UTC" }))
</script>

<template>
  <time :datetime="value">{{ format.format(new Date(value)) }}</time>
</template>
