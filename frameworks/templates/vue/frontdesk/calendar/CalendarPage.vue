<script setup lang="ts">
import { isISODate } from "@ui-sdk/core/date"
import { CalendarDays } from "@lucide/vue"
import { computed, mergeProps, ref, watch } from "vue"

import { civilAt } from "@/components/keyframery/core/event-calendar-date-core"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/keyframery/card"
import { EventCalendar, type CalendarEvent, type CalendarChange, type View } from "@/components/keyframery/event-calendar"

import { asCalendarEvent, calendarZone, eventColorStyles, useCalendarCopy } from "../calendar"
import { iso, NOW, type CalendarEvent as EventRecord } from "../data"
import { ErrorPage } from "../errors"
import { count, fill, localeForLanguage } from "../format"
import { calendarName } from "../calendar-strings"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, me, useStore } from "../store"

import CalendarView from "./CalendarView.vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ calendarId?: string }>()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const copy = useCalendarCopy()
const language = useLanguage()
const locale = computed(() => localeForLanguage(language.value))
const calendar = computed(() => state.calendars.find(({ id }) => id === props.calendarId))
const calendars = computed(() => calendar.value ? [calendar.value] : state.calendars)
const zone = computed(() => calendarZone(state.settings.timezone))
const views: readonly View[] = ["month", "week", "day", "agenda"]
const view = computed(() => views.find((value) => value === router.query.get("view")) ?? "month")
const anchor = computed(() => {
  const date = router.query.get("date") ?? ""
  return isISODate(date) ? date : civilAt(NOW, zone.value)
})
const calendarFilter = ref<readonly string[] | null>()
const visibleCalendarIds = computed(() => calendarFilter.value !== undefined
  ? calendarFilter.value : calendar.value ? null : calendars.value.filter(({ visible }) => visible).map(({ id }) => id))
const region = ref<HTMLDivElement | null>(null)
let focusDay = false
watch([anchor, view], (_, __, onCleanup) => {
  if (view.value !== "day" || !focusDay) return
  focusDay = false
  const frame = requestAnimationFrame(() => {
    region.value?.querySelector<HTMLElement>('[data-view="day"] [role="gridcell"][tabindex="0"]')?.focus({ preventScroll: true })
  })
  onCleanup(() => cancelAnimationFrame(frame))
}, { flush: "post" })

const member = computed(() => me(state))
const people = computed(() => new Map(state.team.map(({ id, name }) => [id, name])))
const events = computed(() => state.events.filter((event) => !props.calendarId || event.calendarId === props.calendarId)
  .map((event) => asCalendarEvent(event, people.value)))
const colorStyles = computed(() => eventColorStyles(calendars.value, events.value))
let removed: EventRecord | undefined
const calendarChoices = computed(() => calendars.value.map((item) => ({ id: item.id, label: calendarName(item, language.value), color: item.color })))
const upcoming = computed(() => events.value.filter((item) => Date.parse(item.end) > NOW)
  .sort((left, right) => Date.parse(left.start) - Date.parse(right.start)).slice(0, 3))
const when = computed(() => new Intl.DateTimeFormat(locale.value, { month: "short", day: "numeric", timeZone: zone.value }))
const time = computed(() => new Intl.DateTimeFormat(locale.value, { timeStyle: "short", timeZone: zone.value }))
const allDayDate = computed(() => new Intl.DateTimeFormat(locale.value, { month: "short", day: "numeric", timeZone: "UTC" }))
const dayLabel = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: "long", timeZone: "UTC" }))
const links = computed(() => [{ id: "", name: copy("All calendars"), color: "" }, ...state.calendars].map((item) => ({
  ...item, active: (props.calendarId ?? "") === item.id,
  link: linkProps(router, item.id ? `/calendar/calendars/${item.id}` : "/calendar"),
})))
const getEventId = () => `event-${crypto.randomUUID()}`

const monthOverflow = {
  open(day: string) {
    focusDay = true
    router.setQuery({ date: day, view: "day" }, { replace: false })
  },
  format(total: number, day: string) {
    const amount = count(total, language.value)
    const label = fill(copy(total === 1 ? "Open day view for {date}, {count} more event" : "Open day view for {date}, {count} more events"), {
      date: `\u2068${dayLabel.value.format(new Date(day))}\u2069`, count: `\u2068${amount}\u2069`,
    })
    return { count: `+${amount}`, more: copy("more"), label }
  },
}

function saveEvent(_: readonly CalendarEvent[], details: CalendarChange) {
  const { mutation } = details
  try {
    if (mutation.kind === "remove") {
      const before = state.events.find((event) => event.id === mutation.id)
      actions.deleteEvent(mutation.id)
      removed = before
      return
    }
    const { id, after } = mutation
    const calendarId = after.calendarId || calendars.value[0]?.id
    if (!calendarId || !calendars.value.some((item) => item.id === calendarId)) throw new Error("Choose a calendar.")
    if ((mutation.kind === "move" || mutation.kind === "resize") && after.allDay === mutation.before.allDay) {
      actions.moveEvent(id, after.start, after.end, calendarId)
      return
    }
    const changes = {
      title: after.title, start: after.start, end: after.end, allDay: after.allDay,
      description: after.description ?? "", location: after.location, calendarId,
    }
    if (mutation.kind === "create") {
      const restored = removed?.id === id ? removed : undefined
      actions.createEvent({ createdBy: member.value?.id ?? "", attendeeIds: member.value ? [member.value.id] : [], ...restored, ...changes, id })
      if (restored) removed = undefined
    } else {
      actions.updateEvent(id, changes)
    }
  } catch {
    details.cancel()
  }
}

</script>

<style>

[data-fd-schedule] [data-view="month"] {
  [data-slot="event-calendar-cell"]:has(> [aria-current="date"]) {
    background: color-mix(in oklab, var(--ec-accent) 8%, var(--card));
  }
  [data-slot="event-calendar-row"]:not([data-grid-header]) {
    min-height: 5.875rem;
  }
  [data-slot="event-calendar-event"] {
    display: block;
    top: calc(1.75rem + var(--ec-card-lane) * 1.3rem);
    height: 1.15rem;
    padding-inline: 0.42rem 0.25rem;
    border-inline-start: 2px solid var(--ec-c);
    background: var(--ec-fill);
  }
  [data-slot="event-calendar-event"][aria-pressed="true"] {
    background: var(--ec-c);
  }
  [data-slot="event-calendar-event"] > :is([aria-hidden], [data-ec-time]) {
    display: none;
  }
  [data-slot="event-calendar-event"] > span:last-child {
    position: static;
    width: auto;
    height: auto;
    margin: 0;
    clip: auto;
    clip-path: none;
    line-height: 1.15rem;
  }
}
@container (max-width: 660px) {
  [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] {
    padding-inline: 0.2rem 0.1rem;
  }
  [data-fd-schedule] [data-view="month"] [data-slot="event-calendar-event"] > span:last-child {
    font-size: 10px;
  }
}

@container (max-width: 420px) {
  /* Let the Arabic view picker share its row with the period and filter controls. */
  [data-fd-schedule]:dir(rtl) [data-slot="event-calendar-view-trigger"] {
    flex: 1 1 7rem;
    min-width: 7rem;
    max-width: 8rem;
  }

  [data-fd-schedule]:dir(rtl) [data-fd-compact-view] {
    width: 100%;
  }

  /* Keep the Arabic Day heading and its action together at phone widths. */
  [data-fd-schedule]:dir(rtl) [data-slot="event-calendar"][data-view="day"]
    [data-slot="event-calendar-toolbar"] > div:first-child {
    flex-wrap: nowrap;
    column-gap: 0.375rem;
  }

  [data-fd-schedule]:dir(rtl) [data-slot="event-calendar"][data-view="day"]
    [data-slot="event-calendar-create"] {
    flex-shrink: 0;
  }
}
</style>

<template>
  <ErrorPage v-if="calendarId && !calendar" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="calendar ? undefined : t('Calendar')" :description="calendar ? undefined : copy('Schedule clinic calls and team events.')"
      :back="calendar ? { to: '/calendar', label: t('Calendar') } : undefined">
      <template v-if="calendar" #title><bdi>{{ calendarName(calendar, language) }}</bdi></template>
    </PageHeader>
    <div class="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_12.5rem]">
      <Card class="min-w-0 [--card-padding:0.875rem] sm:[--card-padding:1rem]">
        <CardContent class="min-w-0 pt-0">
          <div ref="region" data-fd-schedule="">
            <!-- The stylesheet only uses validated event IDs and the five chart tokens. -->
            <component :is="'style'" v-html="colorStyles" />
            <EventCalendar
              :key="`${calendarId ?? 'all'}/${anchor}/${view}`"
              :aria-label="copy('Event calendar')"
              :events="events" :calendars="calendarChoices" @events-change="saveEvent"
              :visible-calendar-ids="visibleCalendarIds" @visible-calendar-ids-change="calendarFilter = $event"
              :default-date="anchor" :default-view="view" :initial-now="iso(NOW)" :available-views="views" :fixed-weeks="false"
              :month-event-limit="2" :month-overflow="monthOverflow"
              :locale="locale" :time-zone="zone" initial-scroll-time="08:00"
              :density="state.appearance.density" :editable="can(state, 'calendar:write') && calendars.length > 0"
              :get-event-id="getEventId"
              class="rounded-lg [--event-calendar-accent:var(--fd-swatch,var(--primary))] [--event-calendar-surface:var(--card)] dark:[--event-calendar-accent:var(--fd-accent,var(--primary))]"
            >
              <template #default="{ state: schedule }"><CalendarView :state="schedule" /></template>
            </EventCalendar>
          </div>
        </CardContent>
      </Card>
      <aside class="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-1" :aria-label="copy('Calendars')">
        <Card class="[--card-gap:0.625rem] [--card-padding:0.875rem]">
          <CardHeader><CardTitle>{{ copy("Calendars") }}</CardTitle></CardHeader>
          <CardContent>
            <nav :aria-label="copy('Calendars')" class="flex flex-col gap-0.5">
              <Button v-for="item in links" :key="item.id" :variant="item.active ? 'default' : 'ghost'" size="sm"
                :class="item.active ? 'justify-start' : 'justify-start bg-none! shadow-none! dark:bg-none! dark:shadow-none!'">
                <template #render="{ props: button, children }">
                  <a v-bind="mergeProps(button, item.link)" :aria-current="item.active ? 'page' : undefined"><component :is="children" /></a>
                </template>
                <span class="grid size-4 shrink-0 place-items-center">
                  <span v-if="item.color" aria-hidden="true" class="size-2 rounded-full" :style="{ background: item.color }" />
                  <CalendarDays v-else v-bind="icon" />
                </span>
                <bdi class="truncate">{{ item.id ? calendarName(item, language) : item.name }}</bdi>
              </Button>
            </nav>
          </CardContent>
        </Card>
        <Card class="[--card-gap:0.375rem] [--card-padding:0.875rem]">
          <CardHeader><CardTitle>{{ copy("Upcoming") }}</CardTitle></CardHeader>
          <CardContent>
            <ul v-if="upcoming.length" class="divide-y divide-border">
              <li v-for="item in upcoming" :key="item.id" class="grid min-w-0 py-2 first:pt-1 last:pb-0">
                <InlineLink :to="`/calendar/${item.id}`" class="block w-fit max-w-full whitespace-normal text-start"><bdi>{{ item.title }}</bdi></InlineLink>
                <span class="text-xs text-muted-foreground" dir="auto">
                  {{ item.allDay ? allDayDate.format(new Date(item.start)) : `${when.format(new Date(item.start))}, ${time.format(new Date(item.start))}` }}
                </span>
              </li>
            </ul>
            <p v-else class="text-xs text-muted-foreground">{{ copy("No upcoming events.") }}</p>
          </CardContent>
        </Card>
      </aside>
    </div>
  </div>
</template>
