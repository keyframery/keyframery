<script setup lang="ts">
import { computed, ref, useId } from "vue"
import type { EventCalendarState, EventInput } from "@/components/keyframery/core/event-calendar-core"
import { formatClock, formatDuration } from "@/components/keyframery/core/event-calendar-date-core"
import { editorInstants, editorValues, readEditor } from "@/components/keyframery/core/event-calendar-model-core"
import { Button } from "@/components/keyframery/button"
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/keyframery/date-picker"
import { DialogClose } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"
import { Switch } from "@/components/keyframery/switch"
import { Textarea } from "@/components/keyframery/textarea"
import { TimeInput } from "@/components/keyframery/time-input"
import { cn } from "@/lib/utils"
import EventCalendarEditor from "@/components/keyframery/event-calendar/EventCalendarEditor.vue"
import { clocks, wallMinutes } from "@/components/keyframery/event-calendar/format"
import { keyClass } from "@/components/keyframery/event-calendar/styles"
import { useCalendarCopy } from "../calendar"
import { date, fill } from "../format"
import { useLanguage } from "../i18n"

const copy = useCalendarCopy()
const language = useLanguage()
const props = defineProps<{ state: EventCalendarState; draft: EventInput }>()
const initial = editorValues(props.draft, props.state.timeZone)
const allDay = ref(props.draft.allDay)
const start = ref(initial.start)
const end = ref(initial.end)
const id = useId()
const locale = computed(() => props.state.options.locale ?? props.state.inheritedLocale)
const dateCopy = {
  en: { choose: "Choose date", selected: "Choose date, {date}" },
  es: { choose: "Elegir fecha", selected: "Elegir fecha, {date}" },
  ar: { choose: "اختيار التاريخ", selected: "اختيار التاريخ، {date}" },
}
const dateLabels = computed(() => dateCopy[language.value])
const dateTriggerLabel = (value: string) => value
  ? fill(dateLabels.value.selected, { date: date(value, language.value) })
  : dateLabels.value.choose
const hourCycle = computed(() => props.state.options.hourCycle && props.state.options.hourCycle !== "locale" ? clocks[props.state.options.hourCycle] : undefined)
const length = computed(() => wallMinutes(start.value, end.value))
const endpoints = computed(() => [
  { name: "start" as const, label: "Starts", value: start.value, selected: initial.startChoice },
  { name: "end" as const, label: "Ends", value: end.value, selected: initial.endChoice },
].map((point) => {
  const choices = allDay.value ? [] : editorInstants(point.value, props.state.timeZone)
  return {
    ...point, date: point.value.slice(0, 10), time: point.value.slice(11, 16),
    offsets: choices.map((timestamp) => ({ value: new Date(timestamp).toISOString(), label: formatClock(timestamp, props.state.timeZone, locale.value, props.state.options.hourCycle, true) })),
  }
}))
const calendars = computed(() => (props.state.options.calendars ?? []).map(({ id, label }) => ({ value: id, label })))
function toggle(value: boolean) {
  start.value = value ? start.value.slice(0, 10) : start.value.slice(0, 10) + "T09:00"
  end.value = value ? end.value.slice(0, 10) : end.value.slice(0, 10) + "T09:30"
  allDay.value = value
}
function set(name: "start" | "end", value: string) {
  if (name === "start") start.value = value
  else end.value = value
}
function pickDate(name: "start" | "end", time: string, next: unknown) {
  if (typeof next === "string") set(name, allDay.value ? next : `${next}T${time || "09:00"}`)
}
function pickTime(name: "start" | "end", date: string, next: string | null) {
  if (next) set(name, `${date}T${next.slice(0, 5)}`)
}
function save(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const data = readEditor(new FormData(event.currentTarget), props.draft, props.state.timeZone)
  if (typeof data === "string") props.state.api.report(data)
  else props.state.api.save(data, event)
}
</script>

<template>
  <EventCalendarEditor>
    <form class="grid gap-4 text-[13px]" @submit.prevent="save">
      <label class="grid gap-1.5 font-medium">{{ copy("Title") }}<Input name="title" required :default-value="draft.title" /></label>
      <div class="grid gap-2.5">
        <div class="flex items-center justify-between gap-2">
          <label :for="id + '-all-day'" class="font-medium">{{ copy("All day") }}</label>
          <Switch :id="id + '-all-day'" name="allDay" :checked="allDay" @checked-change="(checked: boolean) => toggle(checked)" />
        </div>
        <div v-for="point in endpoints" :key="point.name" class="grid gap-1.5">
          <div class="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 @max-[420px]:grid-cols-[3.25rem_minmax(0,1fr)]">
            <span :id="`${id}-${point.name}`" class="font-medium">{{ copy(point.label) }}</span>
            <DatePicker :value="point.date" :locale="locale" @value-change="(next: unknown) => pickDate(point.name, point.time, next)">
              <DatePickerField :aria-labelledby="`${id}-${point.name}`">
                <DatePickerInput :aria-label="copy(`${point.label} date`)" />
                <DatePickerTrigger :aria-label="dateTriggerLabel(point.date)" />
              </DatePickerField>
              <DatePickerContent :aria-label="dateLabels.choose">
                <CalendarHeader>
                  <CalendarPrevious :aria-label="copy('Previous month')" />
                  <CalendarHeading />
                  <CalendarNext :aria-label="copy('Next month')" />
                </CalendarHeader>
                <CalendarGrid />
              </DatePickerContent>
            </DatePicker>
            <TimeInput
              v-if="!allDay" :aria-label="copy(`${point.label} time`)" :value="point.time || null" :locale="locale" :hour-cycle="hourCycle"
              class="@max-[420px]:col-start-2" @value-change="(next: string | null) => pickTime(point.name, point.date, next)"
            />
          </div>
          <input type="hidden" :name="point.name" :value="point.value" />
          <div v-if="point.offsets.length > 1" class="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2">
            <span class="text-xs text-muted-foreground">{{ copy("Offset") }}</span>
            <Select :key="point.value" :name="point.name + 'Choice'" :default-value="point.selected || null" :placeholder="copy('Choose offset')" :items="point.offsets">
              <SelectTrigger :aria-label="copy(`${point.label} offset`)" class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="offset in point.offsets" :key="offset.value" :value="offset.value"><SelectItemText>{{ offset.label }}</SelectItemText><SelectItemIndicator /></SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <p aria-live="polite" :class="cn('ps-[3.75rem] text-xs tabular-nums text-muted-foreground', length <= 0 && 'text-destructive')">
          <span dir="auto">{{ length > 0 ? formatDuration(length * 60_000, locale) : copy("Ends before it starts") }}</span>
        </p>
      </div>
      <div v-if="calendars.length" class="grid gap-1.5">
        <span class="font-medium">{{ copy("Calendar") }}</span>
        <Select name="calendarId" :items="calendars" :default-value="draft.calendarId || null" :placeholder="copy('Unassigned')">
          <SelectTrigger :aria-label="copy('Calendar')" class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem v-for="item in calendars" :key="item.value" :value="item.value"><SelectItemText>{{ item.label }}</SelectItemText><SelectItemIndicator /></SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div data-agent-hidden="" class="grid gap-2.5">
        <label class="grid gap-1.5 font-medium">{{ copy("Location") }}<Input name="location" :default-value="draft.location" /></label>
        <label class="grid gap-1.5 font-medium">{{ copy("Notes") }}<Textarea name="description" :default-value="draft.description" class="min-h-16" /></label>
      </div>
      <p v-if="state.error" role="alert" class="text-destructive">{{ copy(state.error) }}</p>
      <div class="flex justify-end gap-2">
        <DialogClose :class="keyClass">{{ copy("Cancel") }}</DialogClose>
        <Button type="submit" variant="primary">{{ copy("Save event") }}</Button>
      </div>
    </form>
  </EventCalendarEditor>
</template>
