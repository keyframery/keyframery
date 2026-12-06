<script setup lang="ts">
import { RotateCcw } from "@lucide/vue"
import { useId } from "vue"

import { Button } from "@/components/keyframery/button"

import { useT, type Message } from "../i18n"

defineOptions({ inheritAttrs: false })
defineProps<{ title: Message; hint: Message; changed: boolean }>()
const emit = defineEmits<{ reset: [] }>()
const id = useId()
const t = useT()
</script>

<template>
  <section :aria-labelledby="id" class="flex flex-col gap-3 py-5 first:pt-4">
    <div class="flex min-h-7 items-start justify-between gap-3">
      <div class="flex flex-col gap-1">
        <h3 :id="id" class="text-[13px] leading-none font-semibold">{{ t(title) }}</h3>
        <p class="text-[12px] leading-[1.4] text-muted-foreground">{{ t(hint) }}</p>
      </div>
      <Button
        variant="ghost"
        size="sm"
        :aria-label="`${t('Reset')} · ${t(title)}`"
        :disabled="!changed"
        class="-me-1.5 shrink-0 text-muted-foreground transition-opacity data-disabled:opacity-0"
        @click="emit('reset')"
      >
        <RotateCcw />
        {{ t("Reset") }}
      </Button>
    </div>
    <slot />
  </section>
</template>
