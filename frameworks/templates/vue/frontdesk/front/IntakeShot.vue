<script setup lang="ts">
import { CircleCheck, ClipboardCheck } from "@lucide/vue"

import { Badge } from "@/components/keyframery/badge"

import { count, fill } from "../format"
import { useLanguage, useT, type Message } from "../i18n"
import { glyph, panel } from "./front-shots"
import Shot from "./Shot.vue"

const t = useT()
const language = useLanguage()
const items: [Message, boolean][] = [["Contact details", true], ["Insurance card", true], ["Medical history", true], ["Consent form", false]]
</script>

<template>
  <Shot :caption="t(`A patient's intake checklist in Larkspur, three of four forms complete before the visit.`)">
    <div :class="[panel, 'flex flex-col gap-3']">
      <div class="flex items-center justify-between gap-3">
        <span class="flex min-w-0 items-center gap-2 text-[13px] font-semibold"><ClipboardCheck v-bind="glyph" class="shrink-0 text-muted-foreground" />{{ t("Intake before the visit") }}</span>
        <span class="shrink-0 text-[12px] text-muted-foreground tabular-nums">{{ fill(t("{done} of {total}"), { done: count(3, language), total: count(items.length, language) }) }}</span>
      </div>
      <span class="h-1.5 overflow-hidden rounded-full bg-muted"><span class="block h-full w-3/4 rounded-full bg-[color:var(--fd-swatch,oklch(.56_.11_177))]" /></span>
      <ul class="grid gap-1.5">
        <li v-for="[label, done] in items" :key="label" class="flex items-center justify-between gap-3 rounded-[10px] bg-muted/60 px-3 py-2 text-[13px]">
          <span class="flex items-center gap-2">
            <CircleCheck v-if="done" v-bind="glyph" class="text-[color:var(--fd-swatch,oklch(.56_.11_177))]" />
            <span v-else class="size-3.5 rounded-full border border-dashed border-muted-foreground/60" />
            {{ t(label) }}
          </span>
          <Badge v-if="!done" variant="outline">{{ t("Waiting") }}</Badge>
        </li>
      </ul>
    </div>
  </Shot>
</template>
