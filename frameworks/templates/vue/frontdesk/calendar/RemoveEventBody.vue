<script setup lang="ts">
/* The question, the day and time, the series choice and the two keys, shared by every place that asks. */
import { computed, ref } from "vue"
import type { EventCalendarState, RemoveScope } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { AlertDialogDescription, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Radio, RadioGroup } from "@/components/keyframery/radio"
import { elementOf, longWhen, scopes } from "@/components/keyframery/event-calendar/format"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; sheet?: { title: string; time: string } }>()
const emit = defineEmits<{ cancel: [] }>()
const overlay = computed(() => props.state.overlay?.kind === "remove" ? props.state.overlay : null)
const time = computed(() => overlay.value ? longWhen(overlay.value.event, props.state.timeZone, props.model.locale, props.state.options.hourCycle) : "")
const cancelKey = ref<unknown>(null)
defineExpose({ cancel: () => elementOf(cancelKey.value) })
function confirm(event: MouseEvent) {
  props.state.api.confirmRemove({ reason: "remove-confirm", event })
}
</script>

<template>
  <template v-if="overlay">
    <h2 v-if="sheet" :id="sheet.title" class="text-[14px] leading-5 font-semibold tracking-tight break-words">{{ copy("Delete “{title}”?", { title: overlay.event.title }) }}</h2>
    <AlertDialogTitle v-else class="text-[14px] leading-5 break-words">{{ copy("Delete “{title}”?", { title: overlay.event.title }) }}</AlertDialogTitle>
    <p v-if="sheet" :id="sheet.time" class="mt-1 text-[12.5px] leading-[1.35] text-muted-foreground tabular-nums" dir="auto">{{ time }}</p>
    <AlertDialogDescription v-else class="mt-1 text-[12.5px] leading-[1.35] tabular-nums" dir="auto">{{ time }}</AlertDialogDescription>
    <RadioGroup
      v-if="overlay.event.occurrence" aria-label="Which events to delete" :value="overlay.scope" class="mt-3 grid gap-1.5"
      @value-change="(scope: unknown) => state.api.setRemoveScope(scope as RemoveScope)"
    >
      <label v-for="scope in scopes" :key="scope.value" class="flex cursor-pointer items-center gap-2.5 text-[13px] leading-5">
        <Radio :value="scope.value" />{{ scope.label }}
      </label>
    </RadioGroup>
    <p v-if="state.error" role="alert" class="mt-3 text-[12.5px] text-destructive">{{ copy(state.error) }}</p>
    <div class="mt-4 flex justify-end gap-2">
      <Button ref="cancelKey" type="button" size="md" @click="emit('cancel')">{{ copy("Cancel") }}</Button>
      <Button
        type="button" variant="primary" size="md" :data-agent-confirm="copy('Remove {title}, {time}?', { title: overlay.event.title, time })"
        :style="{ '--button-face': 'var(--destructive)', '--button-ink': 'white' }" @click="confirm"
      >{{ copy("Delete event") }}</Button>
    </div>
  </template>
</template>
