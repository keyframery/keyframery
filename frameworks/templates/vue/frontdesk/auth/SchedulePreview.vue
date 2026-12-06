<script setup lang="ts">
import { CalendarDays } from "@lucide/vue"

import { Badge } from "@/components/keyframery/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import { useT } from "../i18n"
import { icon } from "../kit"

defineOptions({ inheritAttrs: false })
const t = useT()
const sampleSchedule = [
  { time: "09:00", title: "Calendar setup", clinic: "Willowmead Health", status: "Confirmed" },
  { time: "10:15", title: "Team onboarding", clinic: "Briarstone Clinic", status: "Confirmed" },
  { time: "11:30", title: "Reminders review", clinic: "Pinewell Family Care", status: "Awaiting reply" },
] as const
</script>

<template>
  <aside :aria-label="t('Sample workspace')" class="hidden items-center justify-center border-s border-border bg-muted/60 px-8 py-12 lg:flex xl:px-14 dark:bg-card">
    <div class="flex w-full max-w-[436px] flex-col gap-4">
      <p class="text-[12px] font-medium text-muted-foreground">{{ t("Larkspur workspace preview") }}</p>
      <Card class="gap-0 [--card-face:var(--background)] [--card-padding:1.25rem]">
        <CardHeader class="flex items-center gap-3 pb-4">
          <span class="grid size-9 shrink-0 place-items-center rounded-[10px] bg-[color-mix(in_oklab,var(--chart-1)_12%,var(--background))] text-[color:var(--chart-1)]">
            <CalendarDays v-bind="icon" />
          </span>
          <div class="min-w-0">
            <CardTitle>{{ t("Clinic onboarding") }}</CardTitle>
            <CardDescription>{{ t("Monday, December 7") }}</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <ul class="divide-y border-y">
            <li v-for="event in sampleSchedule" :key="event.time" class="grid grid-cols-[3.15rem_minmax(0,1fr)_auto] items-center gap-2 py-3.5">
              <span class="text-[12px] text-muted-foreground tabular-nums"><bdi>{{ event.time }}</bdi></span>
              <div class="flex min-w-0 flex-col gap-1">
                <span class="truncate text-[13px] font-medium">{{ event.title }}</span>
                <span class="truncate text-[12px] text-muted-foreground">{{ event.clinic }}</span>
              </div>
              <Badge :variant="event.status === 'Confirmed' ? 'success' : 'secondary'">{{ t(event.status) }}</Badge>
            </li>
          </ul>
          <p class="pt-4 text-[12px] text-muted-foreground">{{ t("Up next: December clinic rollouts") }}</p>
        </CardContent>
      </Card>
    </div>
  </aside>
</template>
