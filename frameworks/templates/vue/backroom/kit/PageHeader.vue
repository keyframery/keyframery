<script setup lang="ts">
import { ArrowLeft } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { mergeProps } from "vue"
import { icon } from "../kit"
import { linkProps, useRouter } from "../router"

defineOptions({ inheritAttrs: false })
defineProps<{ title?: string; description?: string; back?: { to: string; label: string } }>()
const router = useRouter()
</script>

<template>
  <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
    <div class="flex min-w-0 items-start gap-3">
      <Button v-if="back && router.exists(back.to)" variant="ghost" size="icon" :aria-label="back.label" class="mt-0.5 shrink-0 rtl:-scale-x-100">
        <template #render="{ props, children }">
          <a v-bind="mergeProps(props, linkProps(router, back.to))"><component :is="children" /></a>
        </template>
        <ArrowLeft v-bind="icon" />
      </Button>
      <div class="flex min-w-0 flex-col gap-1.5">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <slot name="lead" />
          <h1 data-page-heading tabindex="-1" class="text-[24px] leading-tight font-semibold tracking-tight outline-none">
            <slot name="title">{{ title }}</slot>
          </h1>
          <slot name="badges" />
        </div>
        <p v-if="description || $slots.description" class="text-[13px] text-muted-foreground">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>
    </div>
    <div v-if="$slots.actions" class="flex flex-wrap items-center gap-2"><slot name="actions" /></div>
  </div>
</template>
