<script lang="ts">
  import { untrack, type Snippet } from "svelte"
  import type { EventCalendarState, EventInput } from "$lib/components/keyframery/core/event-calendar-core"
  import { formatClock } from "$lib/components/keyframery/core/event-calendar-date-core"
  import { editorInstants, editorValues, readEditor } from "$lib/components/keyframery/core/event-calendar-model-core"
  import { Button } from "$lib/components/keyframery/button"
  import { DialogClose } from "$lib/components/keyframery/dialog"
  import { cn } from "$lib/utils"
  import EventCalendarEditor from "./event-calendar-editor.svelte"
  import { field, keyClass } from "./styles"

  let { state: calendar, draft, editorFields }: { state: EventCalendarState; draft: EventInput; editorFields?: Snippet<[EventInput]> } = $props()
  const initial = untrack(() => editorValues(draft, calendar.timeZone))
  let allDay = $state(untrack(() => draft.allDay))
  let start = $state(initial.start)
  let end = $state(initial.end)
  const locale = $derived(calendar.options.locale ?? calendar.inheritedLocale)
  const endpoints = $derived([
    { name: "start", label: "Starts", value: start, set: (value: string) => { start = value } },
    { name: "end", label: "Ends", value: end, set: (value: string) => { end = value } },
  ] as const)
  const selectors = $derived([
    { name: "calendarId", label: "Calendar", choices: calendar.options.calendars },
    { name: "categoryId", label: "Category", choices: calendar.options.categories },
  ] as const)

  function toggle(value: boolean) {
    start = value ? start.slice(0, 10) : start + "T09:00"
    end = value ? end.slice(0, 10) : end + "T09:30"
    allDay = value
  }

  function submit(event: SubmitEvent & { currentTarget: HTMLFormElement }) {
    event.preventDefault()
    const data = readEditor(new FormData(event.currentTarget), draft, calendar.timeZone)
    if (typeof data === "string") calendar.api.report(data)
    else calendar.api.save(data, event)
  }
</script>

<EventCalendarEditor>
  <form class="grid gap-3 text-[13px]" onsubmit={submit}>
    <label class="grid gap-1 font-medium">Title<input name="title" required value={draft.title} class={field} /></label>
    <label class="flex items-center gap-2"><input name="allDay" type="checkbox" checked={allDay} onchange={(event) => toggle(event.currentTarget.checked)} /> All day</label>
    <div class="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
      {#each endpoints as { name, label, value, set } (name)}
        {@const choices = allDay ? [] : editorInstants(value, calendar.timeZone)}
        <div class="grid min-w-0 gap-1">
          <label class="grid gap-1 font-medium">{label}
            <input {name} type={allDay ? "date" : "datetime-local"} step={allDay ? undefined : "any"} required {value} onchange={(event) => set(event.currentTarget.value)} class={field} />
          </label>
          {#if choices.length > 1}
            {#key value}<label class="grid gap-1">{label} offset
              <select name={name + "Choice"} class={field} value={initial[name === "start" ? "startChoice" : "endChoice"]}>
                <option value="">Choose offset</option>
                {#each choices as timestamp (timestamp)}<option value={new Date(timestamp).toISOString()}>{formatClock(timestamp, calendar.timeZone, locale, calendar.options.hourCycle, true)}</option>{/each}
              </select>
            </label>{/key}
          {/if}
        </div>
      {/each}
    </div>
    <div class="grid grid-cols-2 gap-2">
      {#each selectors as { name, label, choices } (name)}
        <label class="grid gap-1 font-medium">{label}
          <select {name} class={field} value={draft[name] ?? ""}>
            <option value="">Unassigned</option>
            {#if draft[name] && !choices?.some((choice) => choice.id === draft[name])}<option value={draft[name]}>{draft[name]}</option>{/if}
            {#each choices ?? [] as choice (choice.id)}<option value={choice.id}>{choice.label}</option>{/each}
          </select>
        </label>
      {/each}
    </div>
    <div data-agent-hidden="" class="grid gap-2">
      <label class="grid gap-1">Location<input name="location" value={draft.location} class={field} /></label>
      <label class="grid gap-1">Event link<input name="url" type="url" value={draft.url} class={field} /></label>
      <label class="grid gap-1">Notes<textarea name="description" value={draft.description} class={cn(field, "h-auto min-h-14 py-1.5")}></textarea></label>
      {@render editorFields?.(draft)}
    </div>
    {#if draft.occurrence}<p class="text-xs text-muted-foreground">This event only</p>{/if}
    {#if calendar.error}<p role="alert" class="text-destructive">{calendar.error}</p>{/if}
    <div class="flex justify-end gap-2">
      <DialogClose class={keyClass}>Cancel</DialogClose>
      <Button type="submit">Save event</Button>
    </div>
  </form>
</EventCalendarEditor>
