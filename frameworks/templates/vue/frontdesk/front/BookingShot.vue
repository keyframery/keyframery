<script setup lang="ts">
import { Check } from "@lucide/vue"

import { count, fill } from "../format"
import { useLanguage, useT, type Message } from "../i18n"
import { clock, panel } from "./front-shots"
import Shot from "./Shot.vue"

const t = useT()
const language = useLanguage()
const services: [Message, number, boolean][] = [["New patient consult", 45, true], ["Follow-up", 20, false], ["Physio session", 60, false]]
const days: [Message, number][] = [["Mon", 7], ["Tue", 8], ["Wed", 9], ["Thu", 10], ["Fri", 11]]
const slots = [8 * 60 + 15, 9 * 60, 9 * 60 + 45, 10 * 60 + 30, 13 * 60 + 15, 14 * 60]
</script>

<template>
  <Shot :caption="t(`Larkspur's booking page: a patient picks a visit type, a day and a time.`)">
    <div :class="[panel, 'flex flex-col gap-3.5']">
      <div class="grid gap-1.5">
        <span
          v-for="[name, minutes, selected] in services" :key="name"
          class="flex items-center justify-between gap-3 rounded-[10px] border px-3 py-2 text-[13px]"
          :class="selected ? 'border-foreground/70 bg-background font-medium' : 'border-border text-muted-foreground'"
        >
          <span class="flex items-center gap-2 truncate">
            <span class="grid size-4 shrink-0 place-items-center rounded-full border" :class="selected ? 'border-foreground bg-foreground text-background' : 'border-border'">
              <Check v-if="selected" :size="10" :stroke-width="3" aria-hidden="true" />
            </span>
            {{ t(name) }}
          </span>
          <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ fill(t("{count} min"), { count: count(minutes, language) }) }}</span>
        </span>
      </div>
      <div class="grid grid-cols-5 gap-1.5">
        <span v-for="[name, day] in days" :key="day" class="flex flex-col items-center rounded-[10px] py-1.5" :class="day === 8 ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'">
          <span class="text-[11px]" :class="day === 8 ? 'opacity-80' : 'text-muted-foreground'">{{ t(name) }}</span>
          <span class="text-[14px] font-semibold tabular-nums">{{ count(day, language) }}</span>
        </span>
      </div>
      <div class="grid grid-cols-3 gap-1.5">
        <span
          v-for="slot in slots" :key="slot" dir="ltr"
          class="rounded-[9px] border py-1.5 text-center text-[12px] font-medium tabular-nums"
          :class="slot === 9 * 60 ? 'border-[color:var(--fd-swatch,oklch(.56_.11_177))] bg-[color-mix(in_oklab,var(--fd-swatch,oklch(.56_.11_177))_12%,var(--card))] text-foreground' : 'border-border'"
        >{{ clock(slot, language).replace(/^[0٠]/, "") }}</span>
      </div>
    </div>
  </Shot>
</template>
