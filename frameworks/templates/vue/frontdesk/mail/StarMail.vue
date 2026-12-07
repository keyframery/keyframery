<script setup lang="ts">
import { Star } from "@lucide/vue"

import { Button } from "@/components/keyframery/button"

import type { MailThread } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ thread: MailThread }>()
const t = useT()
const { actions } = useStore()
</script>

<template>
  <Button size="icon" variant="ghost" class="shadow-none!" :aria-label="`${t(thread.starred ? 'Unstar' : 'Star')}: ${thread.subject || t('Untitled draft')}`" :aria-pressed="thread.starred" @click="actions.starMail(thread.id, !thread.starred)">
    <Star v-bind="icon" :class="thread.starred ? 'fill-amber-500 text-amber-600 dark:text-amber-400' : 'text-muted-foreground'" />
  </Button>
</template>
