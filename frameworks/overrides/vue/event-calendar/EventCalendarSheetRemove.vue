<script setup lang="ts">
/* On a phone the question takes the details' place in the same sheet; Cancel brings the details back. */
import { onBeforeUnmount, onMounted, ref, useId } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import EventCalendarRemoveBody from "./EventCalendarRemoveBody.vue"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel> }>()
const id = useId()
const ids = { title: id + "-title", time: id + "-time" }
const body = ref<InstanceType<typeof EventCalendarRemoveBody> | null>(null)
let frame = 0
onMounted(() => { frame = requestAnimationFrame(() => body.value?.cancel()?.focus()) })
onBeforeUnmount(() => cancelAnimationFrame(frame))
function cancel() {
  const sheet = body.value?.cancel()?.closest<HTMLElement>('[data-slot="popover-content"]')
  props.state.api.cancelRemove()
  requestAnimationFrame(() => sheet?.querySelector<HTMLElement>('[aria-label^="More actions"]')?.focus())
}
</script>

<template>
  <div role="alertdialog" aria-modal="true" :aria-labelledby="ids.title" :aria-describedby="ids.time" data-ec-swap="">
    <EventCalendarRemoveBody ref="body" :state="state" :model="model" :sheet="ids" @cancel="cancel" />
  </div>
</template>
