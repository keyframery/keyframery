<script setup lang="ts">
import { Button } from "@/components/keyframery/button"

import type { HelpCategory } from "../data"
import { translate, useLanguage, useT } from "../i18n"
import { useRouter } from "../router"

defineProps<{ topics: HelpCategory[]; selected: string | null }>()
const t = useT()
const language = useLanguage()
const router = useRouter()
</script>

<template>
  <div role="group" :aria-label="t('Browse by topic')" class="flex flex-wrap gap-2">
    <Button
      v-for="{ id, name } in [{ id: null, name: t('All topics') }, ...topics]"
      :key="id ?? 'all'" size="sm" :variant="selected === id ? 'primary' : 'default'"
      :aria-pressed="selected === id" class="min-h-8"
      @click="router.setQuery({ topic: id, question: null }, { replace: false })"
    >
      {{ translate(language, name) }}
    </Button>
  </div>
</template>
