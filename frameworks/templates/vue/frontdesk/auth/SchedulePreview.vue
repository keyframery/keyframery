<script setup lang="ts">
import { ChevronDown, CircleCheck, Globe, MapPin, Plus } from "@lucide/vue"
import type { CSSProperties } from "vue"

import { cn } from "@/lib/utils"

import { time } from "../format"
import { useLanguage, useT, type Language, type Message } from "../i18n"
import { PersonAvatar } from "../kit"

defineOptions({ inheritAttrs: false })
const t = useT()
const language = useLanguage()
const glyph = { size: 14, strokeWidth: 1.75, "aria-hidden": true } as const
const brandColor = "var(--fd-swatch, oklch(.56 .11 177))"
const grid = "grid grid-cols-[2.75rem_repeat(2,minmax(0,1fr))] @min-[32rem]/shot:grid-cols-[3rem_repeat(3,minmax(0,1fr))]"

type Visit = { start: number; minutes: number; patient: string; kind: Message; status?: "in" | "confirmed" | "reminded" | "online" }
type Column = { name: string; role: Message; tint: string; visits: Visit[] }

const columns: Column[] = [
  { name: "Dr. Ana Ruiz", role: "Family medicine", tint: "oklch(.62 .1 177)", visits: [
    { start: 8 * 60, minutes: 30, patient: "Lena Moreau", kind: "Annual check-up", status: "in" },
    { start: 9 * 60, minutes: 45, patient: "Tomás Vidal", kind: "New patient consult", status: "online" },
    { start: 10 * 60 + 15, minutes: 30, patient: "Hana Sato", kind: "Follow-up", status: "confirmed" },
    { start: 11 * 60, minutes: 30, patient: "Ruth Adler", kind: "Follow-up" },
  ] },
  { name: "Dr. Omar Haddad", role: "Pediatrics", tint: "oklch(.62 .12 250)", visits: [
    { start: 8 * 60 + 30, minutes: 30, patient: "Noor Aziz", kind: "Vaccination", status: "in" },
    { start: 9 * 60 + 30, minutes: 45, patient: "Eli Park", kind: "Well-child visit", status: "reminded" },
    { start: 10 * 60 + 45, minutes: 30, patient: "Maya Brooks", kind: "Follow-up", status: "confirmed" },
  ] },
  { name: "Priya Nair", role: "Physiotherapy", tint: "oklch(.7 .12 70)", visits: [
    { start: 8 * 60, minutes: 60, patient: "Sam Okafor", kind: "Physio session", status: "in" },
    { start: 9 * 60 + 15, minutes: 60, patient: "Grace Liu", kind: "Physio session", status: "confirmed" },
    { start: 11 * 60, minutes: 60, patient: "Daniel Roy", kind: "Physio session", status: "reminded" },
  ] },
]

const first = 8 * 60
const hours = [8, 9, 10, 11]
const hourHeight = 76
const now = 9 * 60 + 20
const clock = (minutes: number, language: Language) => time(Date.UTC(2026, 11, 8, 0, minutes), language)

const statusLabel: Record<NonNullable<Visit["status"]>, Message> = {
  in: "Checked in", confirmed: "Confirmed", reminded: "Reminder sent", online: "Booked online",
}

const visitHeight = (visit: Visit) => (visit.minutes / 60) * hourHeight - 6
const visitStyle = (visit: Visit, tint: string): CSSProperties => ({
  top: `${((visit.start - first) / 60) * hourHeight + 3}px`,
  height: `${visitHeight(visit)}px`,
  "--tint": tint,
})
</script>

<template>
  <aside :aria-label="t('Sample workspace')" class="hidden min-w-0 items-center justify-center border-s border-border bg-[color-mix(in_oklab,var(--fd-swatch,#187765)_7%,var(--background))] px-8 py-12 lg:flex xl:px-12 dark:bg-[color-mix(in_oklab,var(--fd-accent,#55bdab)_8%,var(--background))]">
    <div class="flex w-full max-w-[38rem] flex-col gap-8">
      <div class="flex max-w-[28rem] flex-col gap-2">
        <p class="text-[13px] font-medium text-muted-foreground">{{ t("Larkspur workspace preview") }}</p>
        <p class="text-[clamp(1.75rem,2.7vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.04em] text-balance">{{ t("Keep your clinic day on schedule.") }}</p>
      </div>
      <figure class="relative m-0 min-w-0 @container/shot">
        <figcaption class="sr-only">{{ t("Larkspur's day view: three clinicians' appointments for Tuesday morning, with check-ins, confirmations and an online booking.") }}</figcaption>
        <div inert aria-hidden="true" class="select-none">
          <div class="relative">
            <div class="overflow-hidden rounded-[16px] border border-border bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_24px_48px_-24px_rgb(0_0_0/0.22)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.04),0_24px_48px_-24px_rgb(0_0_0/0.8)]">
              <div class="flex items-center gap-2 border-b border-border px-3 py-2.5 sm:gap-3 sm:px-4">
                <span class="hidden h-8 shrink-0 items-center gap-1.5 rounded-[9px] border border-border bg-background px-2.5 text-[12px] font-medium @min-[32rem]/shot:inline-flex">
                  <MapPin v-bind="glyph" class="text-muted-foreground" />{{ t("Northside Clinic") }}<ChevronDown v-bind="glyph" class="text-muted-foreground" />
                </span>
                <span class="min-w-0 truncate text-[13px] font-semibold tracking-tight">{{ t("Tuesday, December 8") }}</span>
                <span class="ms-auto hidden h-8 items-center rounded-[9px] bg-muted p-0.5 text-[12px] font-medium @min-[42rem]/shot:inline-flex">
                  <span class="rounded-[7px] bg-background px-2.5 py-1 shadow-[0_1px_2px_rgb(0_0_0/0.1)]">{{ t("Day") }}</span>
                  <span class="px-2.5 py-1 text-muted-foreground">{{ t("Week") }}</span>
                  <span class="px-2.5 py-1 text-muted-foreground">{{ t("Month") }}</span>
                </span>
                <span class="ms-auto inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-primary px-2.5 text-[12px] shrink-0 font-medium text-primary-foreground @min-[42rem]/shot:ms-0 sm:px-3 sm:text-[13px]">
                  <Plus v-bind="glyph" />{{ t("New appointment") }}
                </span>
              </div>
              <div :class="grid">
                <div class="border-b border-border" />
                <div v-for="(column, index) in columns" :key="column.name"
                  :class="cn('flex min-w-0 items-center gap-2 border-s border-b border-border px-2.5 py-2.5 sm:px-3', index === 2 && 'hidden @min-[32rem]/shot:flex')">
                  <PersonAvatar :person="{ name: column.name.replace(/^Dr\. /, '') }" />
                  <span class="min-w-0">
                    <span class="block truncate text-[12px] font-semibold sm:text-[13px]">{{ column.name }}</span>
                    <span class="block truncate text-[11px] text-muted-foreground sm:text-[12px]">{{ t(column.role) }}</span>
                  </span>
                </div>
              </div>
              <div :class="cn(grid, 'relative h-[228px] @min-[32rem]/shot:h-[304px]')">
                <div class="relative">
                  <span v-for="(hour, index) in hours" :key="hour" dir="ltr"
                    :class="cn('absolute end-2 text-[11px] text-muted-foreground tabular-nums', index === hours.length - 1 && '@max-[32rem]/shot:hidden')"
                    :style="{ top: `${index * hourHeight + 6}px` }">{{ clock(hour * 60, language) }}</span>
                </div>
                <div v-for="(column, index) in columns" :key="column.name"
                  :class="cn('relative border-s border-border', index === 2 && 'hidden @min-[32rem]/shot:block')"
                  :style="{ backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${hourHeight - 1}px, var(--border) ${hourHeight - 1}px ${hourHeight}px)` }">
                  <div v-for="visit in column.visits" :key="visit.patient"
                    :class="cn('absolute inset-x-1.5 z-[2] flex flex-col gap-0.5 overflow-hidden rounded-[8px] border-s-[3px] border-[color:var(--tint)] bg-[color-mix(in_oklab,var(--tint)_11%,var(--card))] px-2 py-1.5 sm:inset-x-2',
                      visit.start + visit.minutes > 11 * 60 && '@max-[32rem]/shot:hidden')"
                    :style="visitStyle(visit, column.tint)">
                    <span class="flex min-w-0 items-center gap-1.5">
                      <span class="truncate text-[12px] leading-4 font-semibold">{{ visit.patient }}</span>
                      <CircleCheck v-if="visit.status === 'in'" :size="12" :stroke-width="2" aria-hidden="true" class="shrink-0 text-[color:var(--tint)]" />
                    </span>
                    <span v-if="visitHeight(visit) > 30" class="truncate text-[11px] leading-4 text-muted-foreground">
                      <bdi dir="ltr">{{ clock(visit.start, language) }}</bdi> · {{ t(visit.kind) }}
                    </span>
                    <span v-if="visitHeight(visit) > 54 && visit.status && visit.status !== 'in'"
                      class="mt-auto truncate text-[11px] leading-4 font-medium text-[color:color-mix(in_oklab,var(--tint)_70%,var(--foreground))]">{{ t(statusLabel[visit.status]) }}</span>
                  </div>
                </div>
                <div class="pointer-events-none absolute inset-x-0 z-[1] flex items-center" :style="{ top: `${((now - first) / 60) * hourHeight - 4}px` }">
                  <span class="ms-[2.5rem] size-2 shrink-0 rounded-full @min-[32rem]/shot:ms-[2.75rem]" :style="{ background: brandColor }" />
                  <span class="h-px flex-1" :style="{ background: brandColor }" />
                </div>
              </div>
            </div>
            <div class="absolute end-4 -bottom-5 z-[3] hidden w-[16rem] rounded-[14px] border border-border bg-popover p-3.5 shadow-[0_16px_40px_-12px_rgb(0_0_0/0.28)] @min-[32rem]/shot:block dark:shadow-[0_0_0_1px_rgb(255_255_255/0.06),0_16px_40px_-12px_rgb(0_0_0/0.8)]">
              <div class="flex items-start gap-3">
                <span class="grid size-8 shrink-0 place-items-center rounded-[9px] bg-[color-mix(in_oklab,var(--fd-swatch,oklch(.56_.11_177))_14%,transparent)] text-[color:var(--fd-swatch,oklch(.56_.11_177))]"><Globe v-bind="glyph" /></span>
                <span class="min-w-0 flex-1">
                  <span class="flex items-center justify-between gap-2">
                    <span class="text-[13px] font-semibold">{{ t("New online booking") }}</span>
                    <span class="text-[11px] text-muted-foreground">{{ t("now") }}</span>
                  </span>
                  <span class="mt-0.5 block text-[12px] leading-[1.45] text-muted-foreground">{{ t("Tomás Vidal booked a new patient consult with Dr. Ana Ruiz at 9:00.") }}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </figure>
    </div>
  </aside>
</template>
