<script setup lang="ts">
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardContent } from "@/components/keyframery/card"
import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"

import { plural } from "../format"
import { shown, starsLabel } from "../reviews"
import { useStore } from "../store"
import Stars from "./Stars.vue"

defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ stars: [stars: number] }>()
const { state } = useStore()
const list = computed(() => shown(state))
const average = computed(() => list.value.length ? list.value.reduce((sum, r) => sum + r.rating, 0) / list.value.length : 0)
const distribution = computed(() => [5, 4, 3, 2, 1].map((n) => ({ n, count: list.value.filter((r) => r.rating === n).length })))
const most = computed(() => Math.max(1, ...distribution.value.map(({ count }) => count)))
</script>

<template>
  <Card class="py-5">
    <CardContent class="grid items-center gap-x-10 gap-y-5 sm:grid-cols-[auto_minmax(0,1fr)]">
      <div class="flex flex-col gap-2 sm:pe-10 sm:shadow-[1px_0_0_var(--border)] rtl:sm:shadow-[-1px_0_0_var(--border)]">
        <span class="text-[13px] text-muted-foreground">Average rating</span>
        <span class="flex items-baseline gap-2">
          <span class="text-[32px] leading-none font-semibold tracking-tight tabular-nums">{{ average.toFixed(1) }}</span>
          <span class="text-[13px] text-muted-foreground">out of 5</span>
        </span>
        <Stars :value="average" size="md" class="-ms-px" />
        <span class="text-[12px] text-muted-foreground">From {{ plural(list.length, "review") }} shown in the shop</span>
      </div>
      <ul class="flex flex-col gap-1" aria-label="Reviews by stars">
        <li v-for="{ n, count } in distribution" :key="n">
          <Button
            variant="ghost"
            size="sm"
            :aria-label="`Show ${starsLabel(n)} reviews, ${count}`"
            class="h-7 w-full justify-start gap-3 rounded-[8px] bg-none! px-2 font-normal shadow-none! dark:bg-none! dark:shadow-none! not-data-disabled:hover:bg-foreground/[0.04]!"
            @click="emit('stars', n)"
          >
            <span class="w-12 shrink-0 text-start text-[12px] text-muted-foreground tabular-nums">{{ starsLabel(n) }}</span>
            <Meter :value="count" :max="most" :aria-label="`${starsLabel(n)}, ${count} reviews`" class="min-w-0 flex-1">
              <MeterTrack class="h-1.5"><MeterIndicator /></MeterTrack>
            </Meter>
            <span class="w-6 shrink-0 text-end text-[12px] tabular-nums">{{ count }}</span>
          </Button>
        </li>
      </ul>
    </CardContent>
  </Card>
</template>
