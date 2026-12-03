<script lang="ts">
import type { PartProps, Speed as SpeedValue } from "@/lib/keyframery"
import type { EventInput } from "@/components/keyframery/core/event-calendar-core"
import type { VNodeChild } from "vue"
import { parts } from "./parts"

interface CalendarExtras {
  speed?: SpeedValue
  editorFields?: (draft: EventInput) => VNodeChild
}
export type EventCalendarProps = Omit<PartProps<typeof parts.Root>, keyof CalendarExtras> & CalendarExtras
</script>

<script setup lang="ts">
/* The shared core owns the calendar instance. This root renders its slots and keeps speed within its overlays. */
import { computed, useAttrs } from "vue"
import { Speed } from "@/lib/keyframery"
import { cn } from "@/lib/utils"
import EventCalendarContent from "./EventCalendarContent.vue"
import { accentDefaults, surface } from "./styles"

defineOptions({ inheritAttrs: false })
const props = defineProps<CalendarExtras & /* @vue-ignore */ EventCalendarProps>()
const attrs = useAttrs()
const forwarded = () => {
  const { class: _class, ...rest } = attrs
  return rest
}
const Part = parts.Root
const base = cn("@container min-w-0 w-full font-sans text-[13px]", accentDefaults, surface)
const rootClass = computed(() => {
  const className = attrs.class
  return typeof className === "function" ? (state: unknown) => cn(base, className(state)) : cn(base, className as string)
})
</script>

<template>
  <Speed :speed="props.speed">
    <Part v-bind="forwarded()" :class="rootClass">
      <template #default="{ state }">
        <slot :state="state">
          <EventCalendarContent :state="state" :editor-fields="props.editorFields">
            <template v-if="$slots['editor-fields']" #editor-fields="{ draft }">
              <slot name="editor-fields" :draft="draft" />
            </template>
          </EventCalendarContent>
        </slot>
      </template>
      <template v-if="$slots.render" #render="scope">
        <slot name="render" v-bind="scope" />
      </template>
    </Part>
  </Speed>
</template>

<style>
@keyframes kf-event-period {
  from { opacity: 0; translate: var(--event-calendar-direction-rtl,var(--event-calendar-direction,0px)) 0; filter: blur(calc(6px * var(--kf-flourish,1))); }
}
@keyframes kf-event-view {
  from { opacity: 0; translate: 0 calc(4px + 4px * var(--kf-flourish,1)); filter: blur(calc(3px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar"] [data-period-motion="forward"] {
  --event-calendar-direction: calc(8px + 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion="backward"] {
  --event-calendar-direction: calc(-8px - 20px * var(--kf-flourish,1));
}
[data-slot="event-calendar"] [data-period-motion]:dir(rtl) { --event-calendar-direction-rtl: calc(-1 * var(--event-calendar-direction,0px)); }
[data-slot="event-calendar"] :is([data-period-motion="forward"], [data-period-motion="backward"]) {
  animation: kf-event-period calc(460ms * var(--kf-speed,1)) var(--ease-spring) both;
}
[data-slot="event-calendar"] [data-period-motion="view"] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
/* Picking an event up: it rises to its lifted scale and shadow, calm in Subtle, with a little overshoot in Springy. */
@keyframes kf-event-lift {
  from { scale: 1; box-shadow: 0 0 0 0 transparent; }
}
[data-slot="event-calendar-event"][data-drag-preview] {
  animation: kf-event-lift calc(180ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* Removing: the card collapses where it stood and fades; the cards beside it glide into the room it
   leaves. Undo plays the same collapse in reverse. Subtle keeps only the fade and the glide. */
@keyframes kf-event-leave {
  to { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
@keyframes kf-event-enter {
  from { opacity: 0; scale: calc(1 - 0.06 * var(--kf-flourish,1)) calc(1 - 0.35 * var(--kf-flourish,1)); filter: blur(calc(2px * var(--kf-flourish,1))); }
}
[data-slot="event-calendar-leaving"] {
  pointer-events: none; transform-origin: 50% 0;
  animation: kf-event-leave calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar-event"][data-entering] {
  transform-origin: 50% 0;
  animation: kf-event-enter calc(320ms * var(--kf-speed,1)) var(--ease-spring) both;
}
/* On a phone the delete question and the details trade places inside one sheet. */
[data-ec-swap] {
  animation: kf-event-view calc(220ms * var(--kf-speed,1)) var(--ease-house) both;
}
[data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] {
  transition-property: inset-inline-start, width, top, height, opacity, background-color;
  transition-duration: calc(320ms * var(--kf-speed,1));
  transition-timing-function: var(--ease-house);
}
@media (prefers-reduced-motion: reduce) {
  [data-slot="event-calendar"] [data-period-motion],
  [data-slot="event-calendar-event"][data-drag-preview],
  [data-slot="event-calendar-event"][data-entering],
  [data-slot="event-calendar-leaving"],
  [data-ec-swap] { animation: none; }
  [data-slot="event-calendar"][data-settling] [data-slot="event-calendar-event"] { transition: none; }
}
</style>
