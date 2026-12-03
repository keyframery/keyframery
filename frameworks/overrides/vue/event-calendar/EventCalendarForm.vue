<script setup lang="ts">
import { computed, defineComponent, ref, type VNodeChild } from "vue"
import type { EventCalendarState, EventInput } from "@/components/keyframery/core/event-calendar-core"
import { formatClock } from "@/components/keyframery/core/event-calendar-date-core"
import { editorInstants, editorValues, readEditor } from "@/components/keyframery/core/event-calendar-model-core"
import { Button } from "@/components/keyframery/button"
import { DialogClose } from "@/components/keyframery/dialog"
import { cn } from "@/lib/utils"
import EventCalendarEditor from "./EventCalendarEditor.vue"
import { field, keyClass } from "./styles"

const props = defineProps<{ state: EventCalendarState; draft: EventInput; editorFields?: (draft: EventInput) => VNodeChild }>()
const initial = editorValues(props.draft, props.state.timeZone)
const allDay = ref(props.draft.allDay)
const start = ref(initial.start)
const end = ref(initial.end)
const locale = computed(() => props.state.options.locale ?? props.state.inheritedLocale)
const endpoints = computed(() => [
  { name: "start", label: "Starts", value: start.value, selected: initial.startChoice },
  { name: "end", label: "Ends", value: end.value, selected: initial.endChoice },
].map((point) => ({ ...point, choices: allDay.value ? [] : editorInstants(point.value, props.state.timeZone) })))
const choices = computed(() => [
  { name: "calendarId", label: "Calendar", items: props.state.options.calendars, value: props.draft.calendarId ?? "" },
  { name: "categoryId", label: "Category", items: props.state.options.categories, value: props.draft.categoryId ?? "" },
])
function toggle(event: Event) {
  const value = (event.target as HTMLInputElement).checked
  start.value = value ? start.value.slice(0, 10) : start.value + "T09:00"
  end.value = value ? end.value.slice(0, 10) : end.value + "T09:30"
  allDay.value = value
}
function changeEndpoint(name: string, event: Event) {
  const value = (event.target as HTMLInputElement).value
  if (name === "start") start.value = value
  else end.value = value
}
function save(event: SubmitEvent) {
  if (!(event.currentTarget instanceof HTMLFormElement)) return
  const data = readEditor(new FormData(event.currentTarget), props.draft, props.state.timeZone)
  if (typeof data === "string") props.state.api.report(data)
  else props.state.api.save(data, event)
}
const CustomFields = defineComponent({ setup: () => () => props.editorFields?.(props.draft) })
</script>

<template>
  <EventCalendarEditor>
    <form class="grid gap-3 text-[13px]" @submit.prevent="save">
      <label class="grid gap-1 font-medium">Title<input name="title" required :value="draft.title" :class="field" /></label>
      <label class="flex items-center gap-2"><input name="allDay" type="checkbox" :checked="allDay" @change="toggle" /> All day</label>
      <div class="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        <div v-for="point in endpoints" :key="point.name" class="grid min-w-0 gap-1">
          <label class="grid gap-1 font-medium">{{ point.label }}
            <input
              :name="point.name" :type="allDay ? 'date' : 'datetime-local'" :step="allDay ? undefined : 'any'" required
              :value="point.value" :class="field" @input="changeEndpoint(point.name, $event)"
            />
          </label>
          <label v-if="point.choices.length > 1" class="grid gap-1">{{ point.label }} offset
            <select :key="point.value" :name="point.name + 'Choice'" :class="field" :value="point.selected">
              <option value="">Choose offset</option>
              <option v-for="timestamp in point.choices" :key="timestamp" :value="new Date(timestamp).toISOString()">
                {{ formatClock(timestamp, state.timeZone, locale, state.options.hourCycle, true) }}
              </option>
            </select>
          </label>
        </div>
      </div>
      <div class="grid grid-cols-2 gap-2">
        <label v-for="choice in choices" :key="choice.name" class="grid gap-1 font-medium">{{ choice.label }}
          <select :name="choice.name" :class="field" :value="choice.value">
            <option value="">Unassigned</option>
            <option v-if="choice.value && !choice.items?.some((item) => item.id === choice.value)" :value="choice.value">{{ choice.value }}</option>
            <option v-for="item in choice.items" :key="item.id" :value="item.id">{{ item.label }}</option>
          </select>
        </label>
      </div>
      <div data-agent-hidden class="grid gap-2">
        <label class="grid gap-1">Location<input name="location" :value="draft.location" :class="field" /></label>
        <label class="grid gap-1">Event link<input name="url" type="url" :value="draft.url" :class="field" /></label>
        <label class="grid gap-1">Notes<textarea name="description" :value="draft.description" :class="cn(field, 'h-auto min-h-14 py-1.5')" /></label>
        <slot name="editor-fields" :draft="draft"><CustomFields /></slot>
      </div>
      <p v-if="draft.occurrence" class="text-xs text-muted-foreground">This event only</p>
      <p v-if="state.error" role="alert" class="text-destructive">{{ state.error }}</p>
      <div class="flex justify-end gap-2">
        <DialogClose :class="keyClass">Cancel</DialogClose>
        <Button type="submit">Save event</Button>
      </div>
    </form>
  </EventCalendarEditor>
</template>
