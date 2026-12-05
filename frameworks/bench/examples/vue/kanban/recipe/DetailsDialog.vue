<script setup lang="ts">
import { computed, ref } from "vue"
import { Button } from "@/components/keyframery/button"
import { Checkbox } from "@/components/keyframery/checkbox"
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "@/components/keyframery/date-picker"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/keyframery/dialog"
import { Field, FieldControl, FieldLabel } from "@/components/keyframery/field"
import { Input } from "@/components/keyframery/input"
import { useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { Textarea } from "@/components/keyframery/textarea"
import Choice from "./Choice.vue"
import { checkoutToday, destinationOptions, detailFor, labelNames, metadata, owners, row, sameFields, writable, type Detail } from "./fixtures"
import ReleaseCover from "./ReleaseCover.vue"

const props = defineProps<{ id: string; detail?: Detail }>()
const emit = defineEmits<{ close: []; save: [detail: Detail] }>()
const api = useKanban()
const state = useKanbanState(s => ({ value: s.value, locked: !writable(s), mode: s.wipMode, visible: s.visibleCardIds, message: s.message }), sameFields)
const source = computed(() => metadata[props.id])
const value = computed(() => state.value.value)
const origin = computed(() => value.value.columnOrder.find(key => value.value.cardOrder[key].includes(props.id)) ?? "")
const status = ref(origin.value)
const comment = ref("")
const existing = props.detail ?? detailFor(props.id)
const draft = ref({ ...existing, comments: [...existing.comments] })
const denied = ref(false)
const destinations = computed(() => destinationOptions(value.value, [props.id], state.value.mode).map(item => ({
  ...item,
  title: item.disabled ? `${value.value.columns[item.id].title} · Full` : value.value.columns[item.id].title,
})))
const labels = [{ id: "none", title: "No label" }, ...labelNames.map(label => ({ id: label, title: label, label }))]

function addComment() {
  const text = comment.value.trim()
  if (!text) return
  draft.value.comments.push(text)
  comment.value = ""
}

function save(event: MouseEvent) {
  const changingColumn = status.value !== origin.value
  if (changingColumn && !api.moveCards([props.id], status.value, undefined, event)) {
    denied.value = true
    return
  }
  if (changingColumn && state.value.visible) api.showColumn(status.value)
  emit("save", { ...draft.value, comments: [...draft.value.comments] })
}
</script>

<template>
  <Dialog open @open-change="open => { if (!open) emit('close') }">
    <DialogContent data-kanban-details="true" class="@container max-h-[min(700px,90dvh)] overflow-y-auto">
      <DialogTitle>{{ value.cards[id]?.title }}</DialogTitle>
      <DialogDescription>{{ id }}{{ source ? ` · ${owners[source.owner]}` : "" }}</DialogDescription>
      <div class="grid gap-5 text-sm @min-[540px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <section aria-label="Card activity" class="grid content-start gap-3">
          <template v-if="id === 'CHK-171'">
            <ReleaseCover />
            <p class="text-muted-foreground">Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p>
          </template>
          <h3 class="font-medium">Activity</h3>
          <p class="text-muted-foreground">Added to the checkout board.</p>
          <p v-for="(text, index) in draft.comments" :key="index" class="rounded-md bg-muted px-3 py-2">{{ text }}</p>
          <form v-if="!state.locked" class="grid gap-2" @submit.prevent="addComment">
            <Textarea aria-label="Comment" placeholder="Write a comment…" :rows="2" :value="comment" @input="comment = ($event.target as HTMLTextAreaElement).value" />
            <Button class="justify-self-end" type="submit" size="sm" :disabled="!comment.trim()">Comment</Button>
          </form>
        </section>
        <section aria-label="Card properties" class="grid min-w-0 content-start gap-3 @min-[540px]:border-s @min-[540px]:border-border @min-[540px]:ps-5">
          <div class="grid gap-1.5">
            <span class="text-xs text-muted-foreground">Status</span>
            <Choice name="Status" :value="status" :disabled="state.locked" :items="destinations" @change="status = $event; denied = false" />
          </div>
          <div class="grid gap-1.5">
            <span class="text-xs text-muted-foreground">Label</span>
            <Choice name="Label" :value="draft.label || 'none'" :disabled="state.locked" :items="labels" @change="draft.label = $event === 'none' ? '' : $event" />
          </div>
          <div class="grid gap-1.5">
            <span class="text-xs text-muted-foreground">Due date</span>
            <DatePicker :disabled="state.locked" :value="draft.due || null" :today="checkoutToday" @value-change="(next: unknown) => { draft.due = typeof next === 'string' ? next : '' }">
              <DatePickerField class="w-full"><DatePickerInput aria-label="Due date" /><DatePickerTrigger /></DatePickerField>
              <DatePickerContent>
                <CalendarHeader><CalendarPrevious /><CalendarHeading /><CalendarNext /></CalendarHeader>
                <CalendarGrid />
              </DatePickerContent>
            </DatePicker>
          </div>
          <Field>
            <FieldLabel>Attachment reference</FieldLabel>
            <FieldControl>
              <template #render="{ props: control }">
                <Input v-bind="control" :disabled="state.locked" :value="draft.attachment" placeholder="URL or file name" @input="draft.attachment = ($event.target as HTMLInputElement).value" />
              </template>
            </FieldControl>
          </Field>
          <label v-if="id === 'CHK-171'" :class="row">
            <Checkbox aria-label="QA payment retry verified" :disabled="state.locked" :checked="draft.checked" @checked-change="checked => { draft.checked = checked === true }" /> QA payment retry verified
          </label>
          <p v-if="denied" role="alert" class="text-xs text-destructive">{{ state.message }}</p>
        </section>
      </div>
      <DialogFooter>
        <DialogClose data-kanban-play-close="true">{{ state.locked ? "Close" : "Cancel" }}</DialogClose>
        <Button v-if="!state.locked" variant="primary" @click="save">Save details</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
