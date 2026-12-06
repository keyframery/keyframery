<script setup lang="ts">
/* A small invoice card that arrives, gets its badge, fills its bar and slides its key, in the chosen style.
   It plays again on every change and on "Play preview". Decorative: the switcher above is the control.
   Every duration is multiplied by --kf-speed and every easing is a house token, so the preview moves
   exactly as the admin's own panels, menus and numbers do in the chosen style. */
import { RotateCcw } from "@lucide/vue"
import { ref } from "vue"

import { Button } from "@/components/keyframery/button"

import type { MotionStyleValue } from "../appearance"
import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
defineProps<{ motion: MotionStyleValue; speed: number }>()
const translate = useT()
const run = ref(0)
const t = (ms: number) => `calc(${ms}ms*var(--kf-speed,1))`
</script>

<template>
  <div class="mt-3 flex flex-col gap-2">
    <div
      :key="`${motion}-${speed}-${run}`"
      aria-hidden="true"
      class="relative h-[92px] overflow-hidden rounded-[12px] bg-[color-mix(in_oklab,var(--muted)_70%,transparent)] p-3 shadow-[inset_0_0_0_1px_var(--border)]"
    >
      <div
        class="flex h-full flex-col justify-between rounded-[9px] bg-background p-2.5 shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_2px_6px_-2px_rgb(0_0_0/0.12)] motion-reduce:animate-none! dark:bg-card dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08)]"
        :style="{ animation: `fd-preview-rise ${t(560)} var(--ease-spring) both` }"
      >
        <div class="flex items-center justify-between">
          <span class="text-[12px] font-semibold tabular-nums">INV-1482</span>
          <span
            class="rounded-full bg-[color-mix(in_oklch,oklch(0.62_0.16_150)_16%,transparent)] px-2 py-0.5 text-[11px] font-medium text-[color:color-mix(in_oklch,oklch(0.62_0.16_150)_82%,var(--foreground))] motion-reduce:animate-none!"
            :style="{ animation: `fd-preview-pop ${t(420)} var(--ease-pop) ${t(260)} both` }"
          >{{ translate("Paid") }}</span>
        </div>
        <div class="flex items-center gap-3">
          <span class="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <span
              class="block h-full origin-left rounded-full bg-[var(--chart-1)] motion-reduce:animate-none! rtl:origin-right"
              :style="{ animation: `fd-preview-fill ${t(700)} var(--ease-house) ${t(380)} both` }"
            />
          </span>
          <span class="relative h-4 w-8 shrink-0 rounded-full bg-[var(--chart-1)] [--fd-preview-travel:16px] rtl:[--fd-preview-travel:-16px]">
            <span
              class="absolute top-0.5 left-0.5 size-3 rounded-full bg-background motion-reduce:animate-none! rtl:right-0.5 rtl:left-auto"
              :style="{ animation: `fd-preview-slide ${t(380)} var(--ease-spring) ${t(620)} both` }"
            />
          </span>
        </div>
      </div>
    </div>
    <div class="flex justify-end">
      <Button size="sm" variant="ghost" @click="run++">
        <RotateCcw v-bind="icon" />
        {{ translate("Play preview") }}
      </Button>
    </div>
  </div>
</template>

<style>
@keyframes fd-preview-rise { from { opacity: 0; translate: 0 14px; scale: 0.96 } to { opacity: 1; translate: 0 0; scale: 1 } }
@keyframes fd-preview-pop { from { opacity: 0; scale: 0.4 } to { opacity: 1; scale: 1 } }
@keyframes fd-preview-fill { from { scale: 0 1 } to { scale: 1 1 } }
@keyframes fd-preview-slide { from { translate: 0 0 } to { translate: var(--fd-preview-travel) 0 } }
</style>
