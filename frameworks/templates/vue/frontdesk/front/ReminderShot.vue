<script setup lang="ts">
import { Bell, CalendarCheck, CircleCheck, Clock3 } from "@lucide/vue"

import { Badge } from "@/components/keyframery/badge"

import { useLanguage, useT, type Message } from "../i18n"
import { clock, glyph, panel } from "./front-shots"
import Shot from "./Shot.vue"

const t = useT()
const language = useLanguage()
const steps: { icon: typeof Bell; label: Message; detail: Message; done: boolean }[] = [
  { icon: CalendarCheck, label: "Booked online", detail: "Dec 2 · 14:08", done: true },
  { icon: Bell, label: "Reminder sent", detail: "Dec 7 · 9:00, a day before", done: true },
  { icon: CircleCheck, label: "Confirmed by the patient", detail: "Dec 7 · 9:12, replied Yes", done: true },
  { icon: Clock3, label: "Checked in", detail: "Expected at 8:55", done: false },
]
</script>

<template>
  <Shot :caption="t(`An appointment's history in Larkspur: booked online, reminded a day before and confirmed by the patient.`)">
    <div :class="[panel, 'flex flex-col gap-3']">
      <div class="flex items-center justify-between gap-3 border-b border-border pb-3">
        <span class="min-w-0">
          <span class="block truncate text-[13px] font-semibold">Tomás Vidal</span>
          <span class="block truncate text-[12px] text-muted-foreground">{{ t("New patient consult") }} · <bdi dir="ltr">{{ clock(9 * 60, language).replace(/^[0٠]/, "") }}</bdi></span>
        </span>
        <Badge variant="success" class="shrink-0">{{ t("Confirmed") }}</Badge>
      </div>
      <ol class="flex flex-col">
        <li v-for="({ icon, label, detail, done }, index) in steps" :key="label" class="relative flex gap-3 pb-3 last:pb-0">
          <span v-if="index < steps.length - 1" class="absolute start-[13px] top-7 bottom-1 w-px bg-border" />
          <span class="grid size-7 shrink-0 place-items-center rounded-full border" :class="done ? 'border-transparent bg-muted text-foreground' : 'border-dashed border-border text-muted-foreground'">
            <component :is="icon" v-bind="glyph" />
          </span>
          <span class="min-w-0 pt-0.5">
            <span class="block text-[13px] font-medium" :class="!done && 'text-muted-foreground'">{{ t(label) }}</span>
            <span class="block text-[12px] text-muted-foreground">{{ t(detail) }}</span>
          </span>
        </li>
      </ol>
    </div>
  </Shot>
</template>
