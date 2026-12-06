<script setup lang="ts">
import { translate, useLanguage } from "../i18n"
import { PageHeader, pageStack } from "../kit"
import PlaceholderBody from "./PlaceholderBody.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ title: string; bare?: boolean }>()
const language = useLanguage()
</script>

<template>
  <main v-if="bare" class="mx-auto w-full max-w-5xl px-4 py-8 [--fd-section:1.75rem] sm:px-8">
    <div :class="pageStack">
      <PageHeader :title="translate(language, title)" />
      <PlaceholderBody :title="title" />
    </div>
  </main>
  <div v-else :class="pageStack">
    <PageHeader :title="translate(language, title)" />
    <PlaceholderBody :title="title" />
  </div>
</template>
