<script lang="ts">
  import { untrack } from "svelte"
  import type { EventCalendarState, EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import { formatClock, formatDuration } from "$lib/components/keyframery/core/event-calendar-date-core"
  import { editorInstants, editorValues, readEditor } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Button } from "$lib/components/keyframery/button"
  import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "$lib/components/keyframery/date-picker"
  import { DialogClose } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { Switch } from "$lib/components/keyframery/switch"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { TimeInput } from "$lib/components/keyframery/time-input"
  import { cn } from "$lib/utils"
  import { EventCalendarEditor } from "$lib/components/keyframery/event-calendar"
  import { clocks, wallMinutes } from "$lib/components/keyframery/event-calendar/format"
  import { keyClass } from "$lib/components/keyframery/event-calendar/styles"

  import { useCalendarCopy } from "./calendar-copy"
  import { date, fill, localeForLanguage } from "./format"
  import { useLanguage } from "./i18n"

  let { state: calendar, draft }: { state: EventCalendarState; draft: EventInput } = $props()
  const copy = useCalendarCopy()
  const language = useLanguage()
  const dateLabels = {
    en: { choose: "Choose date", selected: "Choose date, {date}" },
    es: { choose: "Elegir fecha", selected: "Elegir fecha, {date}" },
    ar: { choose: "اختيار التاريخ", selected: "اختيار التاريخ، {date}" },
  }
  const dateCopy = $derived(dateLabels[language()])
  const initial = untrack(() => editorValues(draft, calendar.timeZone))
  const id = $props.id()
  let allDay = $state(untrack(() => draft.allDay))
  let start = $state(initial.start)
  let end = $state(initial.end)
  const locale = $derived(calendar.options.locale ?? calendar.inheritedLocale)
  const hourCycle = $derived(calendar.options.hourCycle && calendar.options.hourCycle !== "locale" ? clocks[calendar.options.hourCycle] : undefined)
  const length = $derived(wallMinutes(start, end))
  const endpoints = $derived([
    { name: "start" as const, label: "Starts", value: start, selected: initial.startChoice },
    { name: "end" as const, label: "Ends", value: end, selected: initial.endChoice },
  ].map((point) => ({
    ...point, date: point.value.slice(0, 10), time: point.value.slice(11, 16),
    offsets: (allDay ? [] : editorInstants(point.value, calendar.timeZone))
      .map((timestamp) => ({ value: new Date(timestamp).toISOString(), label: formatClock(timestamp, calendar.timeZone, locale, calendar.options.hourCycle, true) })),
  })))
  const calendars = $derived((calendar.options.calendars ?? []).map(({ id, label }) => ({ value: id, label })))

  function toggle(value: boolean) {
    start = value ? start.slice(0, 10) : start.slice(0, 10) + "T09:00"
    end = value ? end.slice(0, 10) : end.slice(0, 10) + "T09:30"
    allDay = value
  }
  function set(name: "start" | "end", value: string) {
    if (name === "start") start = value
    else end = value
  }
  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const data = readEditor(new FormData(event.currentTarget), draft, calendar.timeZone)
    if (typeof data === "string") calendar.api.report(data)
    else calendar.api.save(data, event)
  }
</script>

<EventCalendarEditor>
  <form class="grid gap-4 text-[13px]" onsubmit={submit}>
    <label class="grid gap-1.5 font-medium">{copy("Title")}<Input name="title" required defaultValue={draft.title} /></label>
    <div class="grid gap-2.5">
      <div class="flex items-center justify-between gap-2">
        <label for={id + "-all-day"} class="font-medium">{copy("All day")}</label>
        <Switch id={id + "-all-day"} name="allDay" checked={allDay} onCheckedChange={(checked: boolean) => toggle(checked)} />
      </div>
      {#each endpoints as point (point.name)}
        <div class="grid gap-1.5">
          <div class="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 @max-[420px]:grid-cols-[3.25rem_minmax(0,1fr)]">
            <span class="font-medium">{copy(point.label)}</span>
            <DatePicker value={point.date} locale={localeForLanguage(language())} weekdayFormat={language() === "ar" ? "narrow" : undefined} onValueChange={(next: unknown) => { if (typeof next === "string") set(point.name, allDay ? next : `${next}T${point.time || "09:00"}`) }}>
              <DatePickerField>
                <DatePickerInput aria-label={copy(`${point.label} date`)} />
                <DatePickerTrigger aria-label={point.date ? fill(dateCopy.selected, { date: date(point.date, language()) }) : dateCopy.choose} />
              </DatePickerField>
              <DatePickerContent aria-label={dateCopy.choose}>
                <CalendarHeader>
                  <CalendarPrevious aria-label={copy("Previous month")} />
                  <CalendarHeading />
                  <CalendarNext aria-label={copy("Next month")} />
                </CalendarHeader>
                <CalendarGrid />
              </DatePickerContent>
            </DatePicker>
            {#if !allDay}<TimeInput aria-label={copy(`${point.label} time`)} value={point.time || null} {locale} {hourCycle}
              class="@max-[420px]:col-start-2"
              onValueChange={(next: string | null) => { if (next) set(point.name, `${point.date}T${next.slice(0, 5)}`) }} />{/if}
          </div>
          <input type="hidden" name={point.name} value={point.value} />
          {#if point.offsets.length > 1}<div class="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2">
            <span class="text-xs text-muted-foreground">{copy("Offset")}</span>
            {#key point.value}<Select name={point.name + "Choice"} defaultValue={point.selected || null} placeholder={copy("Choose offset")} items={point.offsets}>
              <SelectTrigger aria-label={copy(`${point.label} offset`)} class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {#each point.offsets as offset (offset.value)}<SelectItem value={offset.value}><SelectItemText>{offset.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
              </SelectContent>
            </Select>{/key}
          </div>{/if}
        </div>
      {/each}
      <p aria-live="polite" class={cn("ps-[3.75rem] text-xs tabular-nums text-muted-foreground", length <= 0 && "text-destructive")}>
        <span dir="auto">{length > 0 ? formatDuration(length * 60_000, locale) : copy("Ends before it starts")}</span>
      </p>
    </div>
    {#if calendars.length}
      <div class="grid gap-1.5">
        <span class="font-medium">{copy("Calendar")}</span>
        <Select name="calendarId" items={calendars} defaultValue={draft.calendarId || null} placeholder={copy("Unassigned")}>
          <SelectTrigger aria-label={copy("Calendar")} class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {#each calendars as item (item.value)}<SelectItem value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
          </SelectContent>
        </Select>
      </div>
    {/if}
    <div data-agent-hidden="" class="grid gap-2.5">
      <label class="grid gap-1.5 font-medium">{copy("Location")}<Input name="location" defaultValue={draft.location} /></label>
      <label class="grid gap-1.5 font-medium">{copy("Notes")}<Textarea name="description" defaultValue={draft.description} class="min-h-16" /></label>
    </div>
    {#if calendar.error}<p role="alert" class="text-destructive">{copy(calendar.error)}</p>{/if}
    <div class="flex justify-end gap-2">
      <DialogClose class={keyClass}>{copy("Cancel")}</DialogClose>
      <Button type="submit" variant="primary">{copy("Save event")}</Button>
    </div>
  </form>
</EventCalendarEditor>
