<script setup lang="ts">
/* Asks before a removal, beside what asked for it: the details' menu, or the event itself; a sheet
   on phones. Cancel has focus, so Enter deletes only from the Delete key itself; Escape goes back. */
import { computed, ref, watchEffect, type CSSProperties } from "vue"
import type { EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { AlertDialog, AlertDialogContent } from "@/components/keyframery/alert-dialog"
import { cn } from "@/lib/utils"
import EventCalendarRemoveBody from "./RemoveEventBody.vue"
import { anchoredPlace, elementOf, type Place, type Rectish } from "@/components/keyframery/event-calendar/format"

const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; anchor: Rectish; returnTo?: () => HTMLElement | null | undefined }>()
const emit = defineEmits<{ cancel: [] }>()
const overlay = computed(() => props.state.overlay?.kind === "remove" ? props.state.overlay : null)
const sheet = computed(() => props.state.compact)
const content = ref<unknown>(null)
const body = ref<InstanceType<typeof EventCalendarRemoveBody> | null>(null)
const place = ref<Place | null>(null)
watchEffect((cleanup) => {
  if (!overlay.value || sheet.value) return
  const panel = elementOf(content.value)
  if (!panel) return
  const measure = () => {
    const next = anchoredPlace(props.anchor, panel)
    const last = place.value
    if (!last || last.x !== next.x || last.y !== next.y || last.arrow !== next.arrow) place.value = next
  }
  measure()
  const frame = requestAnimationFrame(measure)
  window.addEventListener("resize", measure)
  window.addEventListener("scroll", measure, true)
  cleanup(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener("resize", measure)
    window.removeEventListener("scroll", measure, true)
  })
}, { flush: "post" })
const style = computed<CSSProperties>(() => ({
  "--ec-confirm-x": `${place.value?.x ?? -9999}px`, "--ec-confirm-y": `${place.value?.y ?? -9999}px`, "--ec-confirm-arrow": `${place.value?.arrow ?? 0}px`,
}))
/* A task later, so the Escape that closes this has already passed the details under it. */
function close() {
  setTimeout(() => { props.state.api.cancelRemove(); emit("cancel") })
}
const initialFocus = () => body.value?.cancel() ?? null
const finalFocus = computed(() => props.returnTo ?? "none")
</script>

<template>
  <AlertDialog v-if="overlay" :open="true" @open-change="(open: boolean) => { if (!open) close() }">
    <AlertDialogContent
      ref="content" :initial-focus="initialFocus" :final-focus="finalFocus" :data-side="sheet ? undefined : place?.side"
      :data-presentation="sheet ? 'sheet' : 'popover'" :style="style"
      :class="cn('overflow-visible rounded-[14px] p-4',
        sheet ? 'inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-b-none pt-6 pb-[calc(1rem+env(safe-area-inset-bottom))] after:absolute after:top-2 after:left-1/2 after:h-1 after:w-9 after:-translate-x-1/2 after:rounded-full after:bg-foreground/15'
          : 'inset-auto start-auto m-0 w-[19rem] [left:var(--ec-confirm-x)] [top:var(--ec-confirm-y)] data-[side=bottom]:origin-top-right data-[side=top]:origin-bottom-right',
      )"
    >
      <span
        v-if="!sheet" aria-hidden="true"
        :class="cn('absolute left-[calc(var(--ec-confirm-arrow)-6px)] size-3 rotate-45 bg-[var(--alert-dialog-face,var(--popover))]',
          place?.side === 'top' ? '-bottom-1.5 shadow-[1px_1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[1px_1px_0_0_rgb(255_255_255/0.08)]'
            : '-top-1.5 shadow-[-1px_-1px_0_0_rgb(0_0_0/0.06)] dark:shadow-[-1px_-1px_0_0_rgb(255_255_255/0.08)]')"
      />
      <EventCalendarRemoveBody ref="body" :state="state" :model="model" @cancel="close" />
    </AlertDialogContent>
  </AlertDialog>
</template>
