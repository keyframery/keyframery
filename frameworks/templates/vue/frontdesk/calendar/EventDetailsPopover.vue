<script setup lang="ts">
/* The details float beside the event, on whichever side has room, so the week keeps its width. */
import { computed, onBeforeUnmount, ref, watch } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { Popover, PopoverContent } from "@/components/keyframery/popover"
import EventCalendarEventDetails from "./EventDetails.vue"
import EventCalendarSheetRemove from "./RemoveEventSheet.vue"
import { eventAnchor } from "@/components/keyframery/event-calendar/format"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; frame: () => HTMLElement | null | undefined }>()
const anchor = eventAnchor(props.frame, () => props.model.overlayEvent?.id)
const asking = computed(() => props.state.compact && props.state.overlay?.kind === "remove" && props.state.overlay.from === "details")
/* The calendar opens the details itself, so it moves focus into them once they show; Escape brings it back. */
const box = ref<HTMLElement | null>(null)
let frameId = 0
/* Only once it can take focus: focusing it while it is still placed out of sight drops focus to the page. */
function focusIn() {
  cancelAnimationFrame(frameId)
  let tries = 0
  const attempt = () => {
    const dialog = box.value?.closest<HTMLElement>('[role="dialog"]')
    if (!dialog || dialog.contains(document.activeElement)) return
    if (dialog.checkVisibility({ visibilityProperty: true })) dialog.focus({ preventScroll: true })
    else if (++tries < 30) frameId = requestAnimationFrame(attempt)
  }
  frameId = requestAnimationFrame(attempt)
}
watch(() => props.model.overlayEvent?.id, focusIn, { immediate: true, flush: "post" })
onBeforeUnmount(() => cancelAnimationFrame(frameId))
/* Focus that drops to the page because a confirmation above closed is not the reader leaving. */
function openChange(open: boolean, details?: { reason?: string }) {
  if (open) return
  const now = props.state.overlay
  const reason = details?.reason
  const lost = reason === "focus-out" && (!document.activeElement || document.activeElement === document.body)
  if (now?.kind === "remove" && now.from === "details" && props.state.compact) { if (reason !== "focus-out") props.state.api.cancelRemove() }
  else if (now?.kind === "details" && !lost) props.state.api.setOverlay(null)
}
</script>

<template>
  <Popover :open="true" :presentation="state.compact ? 'sheet' : 'popover'" @open-change="openChange">
    <PopoverContent :anchor="anchor" side="end" align="start" :side-offset="10" initial-focus="content" class="w-[18.5rem] p-4 data-[presentation=sheet]:px-4">
      <EventCalendarSheetRemove v-if="asking" :state="state" :model="model" />
      <div v-else key="details" ref="box" :data-ec-swap="state.compact ? '' : undefined">
        <EventCalendarEventDetails
          :state="state" :model="model" titled closable :inline-remove="state.compact"
          @close="state.api.setOverlay(null)"
        />
      </div>
    </PopoverContent>
  </Popover>
</template>
