<script setup lang="ts">
import { computed, type VNodeChild } from "vue"
import type { ChangeDetails } from "@ui-sdk/core"
import type { EventCalendarState, EventInput } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Calendar } from "@/components/keyframery/calendar"
import { Dialog, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import EventCalendarCard from "./EventCalendarCard.vue"
import EventCalendarEventDetails from "./EventCalendarEventDetails.vue"
import EventCalendarForm from "./EventCalendarForm.vue"
import EventCalendarOverflow from "./EventCalendarOverflow.vue"
import { keyClass } from "./styles"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; editorFields?: (draft: EventInput) => VNodeChild }>()
const overlay = computed(() => props.state.overlay)
const question = computed(() => overlay.value?.kind === "remove" ? `Remove ${overlay.value.event.title} on ${overlay.value.event.start.slice(0, 10)}?` : "")
const title = computed(() => {
  const layer = overlay.value
  if (layer?.kind === "date") return "Go to date"
  if (layer?.kind === "filters") return "Calendars"
  if (layer?.kind === "details") return props.model.overlayEvent?.title
  if (layer?.kind === "overflow") return `Events on ${layer.date}`
  return layer?.kind === "editor" && layer.editor.id ? "Edit event" : "New event"
})
function openChange(open: boolean) {
  if (!open) props.state.api.setOverlay(null)
}
function chooseDate(date: unknown, details: ChangeDetails) {
  if (typeof date === "string" && props.state.api.setDate(date, { reason: "date-select", event: details.event }).accepted) openChange(false)
}
</script>

<template>
  <AlertDialog v-if="overlay?.kind === 'remove'" :open="true" @open-change="openChange">
    <AlertDialogContent>
      <AlertDialogTitle>{{ question }}</AlertDialogTitle>
      <AlertDialogDescription>This removes the event from the schedule.</AlertDialogDescription>
      <p v-if="state.error" role="alert" class="text-sm text-destructive">{{ state.error }}</p>
      <div class="flex justify-end gap-2">
        <AlertDialogClose value="cancel" :class="keyClass">Cancel</AlertDialogClose>
        <Button
          type="button" variant="destructive" :data-agent-confirm="question"
          @click="state.api.confirmRemove({ reason: 'remove-confirm', event: $event })"
        >Confirm event removal</Button>
      </div>
    </AlertDialogContent>
  </AlertDialog>
  <Dialog
    v-else-if="overlay && (overlay.kind !== 'details' || model.overlayEvent && state.options.presentation !== 'panel')"
    :open="true" @open-change="openChange"
    :modal="overlay.kind !== 'details' || state.compact || state.options.presentation === 'dialog'"
  >
    <DialogContent class="max-h-[90dvh] max-w-[32rem] overflow-y-auto">
      <DialogTitle>{{ title }}</DialogTitle>
      <Calendar
        v-if="overlay.kind === 'date'"
        :value="state.date" :locale="model.locale" :min="state.options.minDate" :max="state.options.maxDate"
        @value-change="chooseDate"
      />
      <div v-if="overlay.kind === 'filters'" class="grid gap-2 text-sm">
        <label v-for="choice in state.options.calendars" :key="choice.id" class="flex items-center gap-2">
          <input
            type="checkbox" :checked="state.visibleCalendarIds === null || state.visibleCalendarIds.includes(choice.id)"
            @change="state.api.toggleCalendar(choice.id, { reason: 'filter-change', event: $event })"
          />
          {{ choice.label }}
        </label>
      </div>
      <EventCalendarOverflow v-if="overlay.kind === 'overflow'" class="grid max-h-72 gap-1.5 overflow-y-auto">
        <EventCalendarCard v-for="item in model.overlayCards" :key="item.key" :item="item" :state="state" />
      </EventCalendarOverflow>
      <EventCalendarEventDetails v-if="overlay.kind === 'details'" :state="state" :model="model" />
      <EventCalendarForm v-if="overlay.kind === 'editor'" :key="overlay.editor.id ?? 'new'" :state="state" :draft="overlay.editor.draft" :editor-fields="editorFields">
        <template v-if="$slots['editor-fields']" #editor-fields="{ draft }">
          <slot name="editor-fields" :draft="draft" />
        </template>
      </EventCalendarForm>
    </DialogContent>
  </Dialog>
</template>
