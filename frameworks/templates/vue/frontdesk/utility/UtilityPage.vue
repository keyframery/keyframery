<script setup lang="ts">
import { ArrowLeft, ArrowRight, CalendarClock, RotateCw } from "@lucide/vue"
import { mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "@/components/keyframery/timeline"

import { authAddress } from "../auth"
import AuthFrame from "../auth/AuthFrame.vue"
import type { AuthMessage } from "../auth-strings"
import { localeForLanguage, time } from "../format"
import { useT } from "../i18n"
import { icon, PageHeader, pageStack, WorkspaceMark } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
defineProps<{ page: "coming-soon" | "maintenance" | "terms" | "timeline" }>()
const router = useRouter()
const { state } = useStore()
const t = useT()

const releases = [
  { version: "2.8", date: "2026-12-15", status: "upcoming", title: "Self-service rescheduling", body: "Patients will be able to move an appointment from their confirmation email." },
  { version: "2.7", date: "2026-12-03", status: "current", title: "Multi-location calendars", body: "Switch between clinic locations and see where each provider is available." },
  { version: "2.6", date: "2026-11-18", status: "complete", title: "Appointment reminders", body: "Set email reminders per appointment type and see delivery status." },
  { version: "2.5", date: "2026-11-04", status: "complete", title: "Intake form links", body: "Add a clinic's intake form to the booking confirmation." },
] as const

const terms = [
  { title: "Workspace access", text: "Administrators manage who can enter a workspace and what each teammate can see. Each teammate is responsible for keeping their sign-in details private." },
  { title: "Sample data", text: "This preview uses fictional records. Use the sample accounts and skip any patient, billing or personal information when trying the forms." },
  { title: "Changes during the preview", text: "This demo runs in your browser. Changes to sample records, accounts and billing details are cleared when you reload." },
] as const satisfies ReadonlyArray<{ title: AuthMessage; text: AuthMessage }>

const localDate = (day: string) => new Intl.DateTimeFormat(localeForLanguage(state.appearance.language), { dateStyle: "medium", timeZone: "UTC", calendar: "gregory" }).format(new Date(day))
const fromSignUp = () => router.query.get("from") === "sign-up"
const reload = () => window.location.reload()
</script>

<template>
  <div v-if="page === 'timeline'" :class="pageStack">
    <PageHeader :title="t('Release timeline')" :description="t(`What's shipped and what's coming to Larkspur.`)" />
    <Card class="w-full max-w-3xl">
      <CardHeader>
        <CardTitle>{{ t("Product updates") }}</CardTitle>
        <CardDescription>{{ t("November and December 2026") }}</CardDescription>
      </CardHeader>
      <CardContent>
        <Timeline :aria-label="t('Product updates')">
          <TimelineItem v-for="release in releases" :key="release.version" :value="release.version" :status="release.status">
            <TimelineMarker />
            <TimelineConnector />
            <TimelineTitle>{{ t(release.title) }}</TimelineTitle>
            <TimelineTime :date-time="release.date">
              {{ localDate(release.date) }}<span v-if="release.status === 'upcoming'"> · {{ t("Planned") }}</span>
            </TimelineTime>
            <TimelineDescription>{{ t(release.body) }}</TimelineDescription>
          </TimelineItem>
        </Timeline>
      </CardContent>
    </Card>
  </div>

  <main v-else-if="page === 'terms'" class="min-h-svh bg-background">
    <div class="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-8 sm:px-10 sm:py-12">
      <header class="flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2.5 text-[14px] font-semibold tracking-tight">
          <WorkspaceMark />
          {{ state.settings.name }}
        </div>
        <Button size="sm">
          <template #render="{ props: part, children }">
            <a v-bind="mergeProps(part, linkProps(router, fromSignUp() ? authAddress(router, '/sign-up') : '/'))"><component :is="children" /></a>
          </template>
          <ArrowLeft v-bind="icon" class="rtl:-scale-x-100" />
          {{ t(fromSignUp() ? "Back to sign up" : "Back to the dashboard") }}
        </Button>
      </header>
      <PageHeader :title="t('Workspace terms')" :description="t('Effective December 1, 2026')" />
      <article class="flex flex-col gap-7 border-t border-border pt-7">
        <section v-for="term in terms" :key="term.title" class="grid gap-2">
          <h2 class="text-[16px] font-semibold tracking-tight">{{ t(term.title) }}</h2>
          <p class="max-w-prose text-[14px] leading-relaxed text-muted-foreground">{{ t(term.text) }}</p>
        </section>
      </article>
    </div>
  </main>

  <AuthFrame v-else-if="page === 'maintenance'" :title="t('Scheduled maintenance')" :description="t(`We're updating the clinic calendar and appointment reminders.`)">
    <div class="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
      <CalendarClock v-bind="icon" class="mt-0.5 shrink-0 text-muted-foreground" />
      <div class="grid gap-1">
        <p class="font-medium">{{ t("Maintenance window") }}</p>
        <p class="text-muted-foreground"><time datetime="2026-12-12T03:00:00Z">{{ localDate("2026-12-12") }}</time> · <bdi dir="ltr">{{ time("2026-12-12T03:00:00Z", t.language) }}–{{ time("2026-12-12T03:30:00Z", t.language) }} UTC</bdi></p>
        <p class="mt-1 text-muted-foreground">{{ t("Patient booking stays available during the update.") }}</p>
      </div>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button variant="primary" size="lg" @click="reload">
        <RotateCw v-bind="icon" />
        {{ t("Check again") }}
      </Button>
      <Button size="lg">
        <template #render="{ props: part, children }">
          <a v-bind="mergeProps(part, linkProps(router, '/'))"><component :is="children" /></a>
        </template>
        {{ t("Back to the dashboard") }}
      </Button>
    </div>
  </AuthFrame>

  <AuthFrame v-else :title="t('Self-service rescheduling')" :description="t('Soon patients can change a booking from the link in their confirmation email.')">
    <div class="flex flex-wrap items-center gap-2 text-[13px] text-muted-foreground">
      <Badge variant="secondary">{{ t("Coming soon") }}</Badge>
      <time datetime="2026-12-15">{{ localDate("2026-12-15") }}</time>
    </div>
    <div class="flex flex-wrap gap-2">
      <Button variant="primary" size="lg">
        <template #render="{ props: part, children }">
          <a v-bind="mergeProps(part, linkProps(router, '/timeline'))"><component :is="children" /></a>
        </template>
        {{ t("See release timeline") }}
        <ArrowRight v-bind="icon" class="rtl:-scale-x-100" />
      </Button>
      <Button size="lg">
        <template #render="{ props: part, children }">
          <a v-bind="mergeProps(part, linkProps(router, '/'))"><component :is="children" /></a>
        </template>
        {{ t("Back to the dashboard") }}
      </Button>
    </div>
  </AuthFrame>
</template>
