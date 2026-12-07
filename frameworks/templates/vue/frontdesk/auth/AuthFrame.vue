<script setup lang="ts">
import { Columns2, Square } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { cn } from "@/lib/utils"

import { fill } from "../format"
import { useT } from "../i18n"
import { icon, WorkspaceMark } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import SchedulePreview from "./SchedulePreview.vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ title: string; description?: string; layouts?: boolean }>(), { layouts: false })
defineSlots<{ default(): unknown; description?(): unknown; footer?(): unknown }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const split = computed(() => {
  const variant = router.query.get("variant")
  return props.layouts && (variant === "split" || (variant !== "centered" && router.path === "/sign-in"))
})
</script>

<template>
  <div :class="cn('grid min-h-svh bg-background', split && 'lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]')" :data-auth-variant="split ? 'split' : 'centered'">
    <main class="flex min-w-0 flex-col px-6 py-8 sm:px-10">
      <header class="flex min-w-0 items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <WorkspaceMark size="md" />
          <span class="text-[14px] font-semibold tracking-tight">{{ state.settings.name }}</span>
        </div>
        <Button v-if="layouts" variant="ghost" size="sm" class="hidden lg:inline-flex" @click="router.setQuery({ variant: split ? 'centered' : 'split' })">
          <Square v-if="split" v-bind="icon" />
          <Columns2 v-else v-bind="icon" />
          {{ split ? t("Centered view") : t("Split view") }}
        </Button>
      </header>
      <div class="mx-auto flex w-full max-w-[380px] flex-1 flex-col justify-center gap-6 py-10 sm:gap-7 sm:py-12">
        <div class="flex flex-col gap-2">
          <h1 data-page-heading tabindex="-1" class="text-[26px] leading-tight font-semibold tracking-tight outline-none">{{ title }}</h1>
          <div class="text-[14px] text-muted-foreground"><slot name="description">{{ description }}</slot></div>
        </div>
        <slot />
        <div v-if="$slots.footer" class="text-[13px] text-muted-foreground"><slot name="footer" /></div>
      </div>
      <p class="text-[12px] text-muted-foreground"><bdi dir="ltr">{{ fill(t("© 2026 {company}"), { company: state.settings.legalName }) }}</bdi></p>
    </main>
    <SchedulePreview v-if="split" />
  </div>
</template>
