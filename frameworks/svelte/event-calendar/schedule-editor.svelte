<script lang="ts">
  import { untrack, type Snippet } from "svelte"
  import type { CalendarChoice, EventCalendarState, EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import { formatClock, formatDuration } from "$lib/components/keyframery/core/event-calendar-date-core"
  import { editorInstants, editorValues, readEditor } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Button } from "$lib/components/keyframery/button"
  import { DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "$lib/components/keyframery/date-picker"
  import { DialogClose } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { Switch } from "$lib/components/keyframery/switch"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { TimeInput } from "$lib/components/keyframery/time-input"
  import { cn } from "$lib/utils"
  import EventCalendarEditor from "./event-calendar-editor.svelte"
  import { clocks, wallMinutes } from "./format"
  import { keyClass } from "./styles"

  type Choice = Pick<CalendarChoice, "id" | "label">
  let { state: calendar, draft, editorFields }: { state: EventCalendarState; draft: EventInput; editorFields?: Snippet<[EventInput]> } = $props()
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
  /* An id the lists no longer offer stays choosable under its own name. */
  const keep = (choices: readonly Choice[], value?: string): Choice[] => value && !choices.some((choice) => choice.id === value) ? [...choices, { id: value, label: value }] : [...choices]
  const lists = $derived.by(() => {
    const calendars = calendar.options.calendars ?? []
    const categories = calendar.options.categories ?? []
    if (!calendars.length && !categories.length && !draft.calendarId && !draft.categoryId) return []
    return [
      { name: "calendarId" as const, label: "Calendar", choices: keep(calendars, draft.calendarId) },
      { name: "categoryId" as const, label: "Category", choices: keep(categories, draft.categoryId) },
    ].map((list) => ({ ...list, items: list.choices.map((choice) => ({ value: choice.id, label: choice.label })) }))
  })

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
    <label class="grid gap-1.5 font-medium">Title<Input name="title" required defaultValue={draft.title} /></label>
    <div class="grid gap-2.5">
      <div class="flex items-center justify-between gap-2">
        <label for={id + "-all-day"} class="font-medium">All day</label>
        <Switch id={id + "-all-day"} name="allDay" checked={allDay} onCheckedChange={(checked: boolean) => toggle(checked)} />
      </div>
      {#each endpoints as point (point.name)}
        <div class="grid gap-1.5">
          <div class="grid grid-cols-[3.25rem_minmax(0,1fr)_auto] items-center gap-2 @max-[420px]:grid-cols-[3.25rem_minmax(0,1fr)]">
            <span id={`${id}-${point.name}`} class="font-medium">{point.label}</span>
            <DatePicker value={point.date} {locale} onValueChange={(next: unknown) => { if (typeof next === "string") set(point.name, allDay ? next : `${next}T${point.time || "09:00"}`) }}>
              <DatePickerField aria-labelledby={`${id}-${point.name}`}><DatePickerInput aria-label={`${point.label} date`} /><DatePickerTrigger /></DatePickerField>
              <DatePickerContent />
            </DatePicker>
            {#if !allDay}<TimeInput aria-label={`${point.label} time`} value={point.time || null} {locale} {hourCycle}
              class="@max-[420px]:col-start-2"
              onValueChange={(next: string | null) => { if (next) set(point.name, `${point.date}T${next.slice(0, 5)}`) }} />{/if}
          </div>
          <input type="hidden" name={point.name} value={point.value} />
          {#if point.offsets.length > 1}<div class="grid grid-cols-[3.25rem_minmax(0,1fr)] items-center gap-2">
            <span class="text-xs text-muted-foreground">Offset</span>
            {#key point.value}<Select name={point.name + "Choice"} defaultValue={point.selected || null} placeholder="Choose offset" items={point.offsets}>
              <SelectTrigger aria-label={`${point.label} offset`} class="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>
                {#each point.offsets as offset (offset.value)}<SelectItem value={offset.value}><SelectItemText>{offset.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
              </SelectContent>
            </Select>{/key}
          </div>{/if}
        </div>
      {/each}
      <p aria-live="polite" class={cn("ps-[3.75rem] text-xs tabular-nums text-muted-foreground", length <= 0 && "text-destructive")}>
        <span dir="auto">{length > 0 ? formatDuration(length * 60_000, locale) : "Ends before it starts"}</span>
      </p>
    </div>
    {#if lists.length}<div class="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
      {#each lists as list (list.name)}<div class="grid gap-1.5"><span class="font-medium">{list.label}</span>
        <!-- A Keyframery Select that submits under its name, with "Unassigned" as its empty choice. -->
        <Select name={list.name} items={list.items} defaultValue={draft[list.name] || null} placeholder="Unassigned">
          <SelectTrigger aria-label={list.label} class="w-full"><SelectValue /></SelectTrigger>
          <SelectContent>
            {#each list.items as item (item.value)}<SelectItem value={item.value}><SelectItemText>{item.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
          </SelectContent>
        </Select>
      </div>{/each}
    </div>{/if}
    <div data-agent-hidden="" class="grid gap-2.5">
      <label class="grid gap-1.5 font-medium">Location<Input name="location" defaultValue={draft.location} /></label>
      <label class="grid gap-1.5 font-medium">Event link<Input name="url" type="url" defaultValue={draft.url} /></label>
      <label class="grid gap-1.5 font-medium">Notes<Textarea name="description" defaultValue={draft.description} class="min-h-16" /></label>
      {@render editorFields?.(draft)}
    </div>
    {#if draft.occurrence}<p class="text-xs text-muted-foreground">This event only</p>{/if}
    {#if calendar.error}<p role="alert" class="text-destructive">{calendar.error}</p>{/if}
    <div class="flex justify-end gap-2">
      <DialogClose class={keyClass}>Cancel</DialogClose>
      <Button type="submit" variant="primary">Save event</Button>
    </div>
  </form>
</EventCalendarEditor>
