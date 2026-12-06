<script setup lang="ts">
import { MapPin } from "@lucide/vue"

import { count } from "../format"
import { useLanguage, useT, type Message } from "../i18n"
import { glyph, panel } from "./front-shots"
import Shot from "./Shot.vue"

const t = useT()
const language = useLanguage()
const sites: [Message, number, number][] = [["Northside Clinic", 22, 24], ["Riverside Clinic", 15, 20], ["Eastgate Clinic", 9, 16]]
</script>

<template>
  <Shot :caption="t(`Today's bookings at three clinic locations, side by side in Larkspur.`)">
    <div :class="[panel, 'flex flex-col gap-3']">
      <span class="flex items-center justify-between gap-3 text-[13px] font-semibold">
        {{ t("Today across locations") }}
        <span class="text-[12px] font-normal text-muted-foreground">{{ t("Booked") }}</span>
      </span>
      <ul class="grid gap-3">
        <li v-for="[name, booked, total] in sites" :key="name" class="grid gap-1.5">
          <span class="flex items-baseline justify-between gap-3 text-[13px]">
            <span class="flex items-center gap-2"><MapPin v-bind="glyph" class="text-muted-foreground" />{{ t(name) }}</span>
            <span class="text-[12px] text-muted-foreground tabular-nums" dir="ltr">{{ count(booked, language) }} / {{ count(total, language) }}</span>
          </span>
          <span class="h-1.5 overflow-hidden rounded-full bg-muted">
            <span class="block h-full rounded-full bg-foreground/75" :style="{ width: `${booked / total * 100}%` }" />
          </span>
        </li>
      </ul>
    </div>
  </Shot>
</template>
