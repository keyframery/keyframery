<script setup lang="ts">
import { CalendarDays, Clock3, MapPin, UsersRound } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { eventCivilRange } from "@/components/keyframery/core/event-calendar-layout-core"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"

import { asCalendarEvent, calendarZone, useCalendarCopy } from "../calendar"
import { ErrorPage } from "../errors"
import { localeForLanguage } from "../format"
import { calendarName } from "../calendar-strings"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ id: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const copy = useCalendarCopy()
const language = useLanguage()
const event = computed(() => state.events.find(({ id }) => id === props.id))
const calendar = computed(() => state.calendars.find(({ id }) => id === event.value?.calendarId))
const zone = computed(() => calendarZone(state.settings.timezone))
const attendees = computed(() => state.team.filter(({ id }) => event.value?.attendeeIds.includes(id)))
const schedule = computed(() => {
  if (!event.value) return "/calendar"
  const date = eventCivilRange(asCalendarEvent(event.value, new Map()), zone.value).start
  return `/calendar?view=day&date=${date}`
})
const dateLabel = computed(() => {
  const current = event.value
  if (!current) return ""
  const format = new Intl.DateTimeFormat(localeForLanguage(language.value), current.allDay
    ? { dateStyle: "full", timeZone: "UTC" }
    : { dateStyle: "medium", timeStyle: "short", timeZone: zone.value })
  return format.formatRange(new Date(current.start), new Date(Date.parse(current.end) - (current.allDay ? 1 : 0)))
})
</script>

<template>
  <ErrorPage v-if="!event" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :back="{ to: '/calendar', label: t('Calendar') }">
      <template #title><bdi>{{ event.title }}</bdi></template>
      <template #actions>
        <Button>
          <template #render="{ props: button, children }">
            <a v-bind="mergeProps(button, linkProps(router, schedule))"><component :is="children" /></a>
          </template>
          <CalendarDays v-bind="icon" />{{ copy("Show in calendar") }}
        </Button>
      </template>
    </PageHeader>
    <div class="grid min-w-0 items-start gap-[var(--fd-section)] lg:grid-cols-[minmax(0,1fr)_minmax(15rem,0.52fr)]">
      <Card>
        <CardHeader><CardTitle>{{ copy("Details") }}</CardTitle></CardHeader>
        <CardContent class="grid min-w-0 gap-4 text-[13px]">
          <div class="flex items-start gap-2.5">
            <Clock3 v-bind="icon" class="mt-0.5 shrink-0 text-muted-foreground" />
            <div class="grid gap-0.5">
              <span class="font-medium" dir="auto">{{ dateLabel }}</span>
              <span class="text-xs text-muted-foreground" dir="auto">{{ event.allDay ? copy("All day") : zone.replaceAll("_", " ") }}</span>
            </div>
          </div>
          <div v-if="calendar" class="flex items-center gap-2.5">
            <CalendarDays v-bind="icon" class="shrink-0 text-muted-foreground" />
            <InlineLink :to="`/calendar/calendars/${calendar.id}`">
              <Badge variant="secondary" class="gap-1.5">
                <span aria-hidden="true" class="size-1.5 rounded-full" :style="{ background: calendar.color }" /><bdi>{{ calendarName(calendar, language) }}</bdi>
              </Badge>
            </InlineLink>
          </div>
          <div v-if="event.location" class="flex items-start gap-2.5">
            <MapPin v-bind="icon" class="mt-0.5 shrink-0 text-muted-foreground" /><bdi>{{ event.location }}</bdi>
          </div>
          <p v-if="event.description" class="wrap-anywhere whitespace-pre-wrap border-t border-border pt-4 text-muted-foreground" dir="auto">{{ event.description }}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2"><UsersRound v-bind="icon" class="text-muted-foreground" />{{ copy("Attendees") }}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul v-if="attendees.length" class="grid gap-3">
            <li v-for="person in attendees" :key="person.id" class="flex min-w-0 items-center gap-2.5">
              <PersonAvatar :person="person" />
              <div class="grid min-w-0">
                <bdi class="truncate text-[13px] font-medium">{{ person.name }}</bdi>
                <bdi class="truncate text-xs text-muted-foreground">{{ person.title }}</bdi>
              </div>
            </li>
          </ul>
          <p v-else class="text-[13px] text-muted-foreground">{{ copy("No attendees.") }}</p>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
