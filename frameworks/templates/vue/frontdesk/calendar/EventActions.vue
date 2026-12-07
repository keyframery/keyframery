<script setup lang="ts">
/* Edit and Move stay one press away; the rarer actions sit in a menu, with Delete last. */
import { computed, ref } from "vue"
import type { CalendarEvent, EventCalendarOptions, EventCalendarState } from "@/components/keyframery/core/event-calendar-core"
import type { calendarModel } from "@/components/keyframery/core/event-calendar-model-core"
import { Button } from "@/components/keyframery/button"
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/keyframery/menu"
import { cn } from "@/lib/utils"
import EventCalendarRemoveConfirm from "./RemoveEventConfirm.vue"
import { elementOf } from "@/components/keyframery/event-calendar/format"
import { useCalendarCopy } from "../calendar"

const copy = useCalendarCopy()
const props = defineProps<{ state: EventCalendarState; model: ReturnType<typeof calendarModel>; event: CalendarEvent; indent?: boolean; inlineRemove?: boolean }>()
const more = ref<unknown>(null)
const can = (kind: Parameters<NonNullable<EventCalendarOptions["canEditEvent"]>>[0]) => props.state.options.canEditEvent?.(kind, props.event) !== false
const hasMore = computed(() => can("resize") || can("remove"))
const removing = computed(() => props.state.overlay?.kind === "remove" && props.state.overlay.from === "details")
const input = (event: Event) => ({ reason: "event-press", event })
const anchor = { getBoundingClientRect: () => elementOf(more.value)?.getBoundingClientRect() ?? new DOMRect() }
const moreButton = () => elementOf(more.value)
function refocus() {
  requestAnimationFrame(() => moreButton()?.focus())
}
function select(action: "start" | "end" | "delete", event?: Event) {
  const nativeEvent = event ?? new Event("select")
  if (action === "delete") props.state.api.requestRemove(props.event, input(nativeEvent), "details")
  else props.state.api.editOnGrid(props.event.id, action)
}
</script>

<template>
  <!-- Under a heading, the actions start on the same edge as the time and chips. -->
  <div :class="cn('flex flex-wrap items-center gap-2 border-t border-border pt-3', indent && 'ms-5')">
    <Button v-if="can('update')" type="button" variant="primary" size="sm" @click="state.api.edit(event.id)">{{ copy("Edit") }}</Button>
    <Button v-if="can('move')" type="button" size="sm" @click="state.api.editOnGrid(event.id, 'move')">{{ copy("Move") }}</Button>
    <Menu v-if="hasMore">
      <MenuTrigger ref="more" :aria-label="copy('More actions for {title}', { title: event.title })" data-fd-event-actions="" class="ms-auto h-7 w-7 px-0"><span aria-hidden="true" class="text-base leading-none">⋯</span></MenuTrigger>
      <MenuContent align="end" class="w-48">
        <MenuItem v-if="can('resize')" value="start" @select="select('start')">{{ copy("Change start") }}</MenuItem>
        <MenuItem v-if="can('resize')" value="end" @select="select('end')">{{ copy("Change end") }}</MenuItem>
        <template v-if="can('remove')">
          <MenuSeparator />
          <MenuItem value="delete" class="text-destructive" @select="(event: Event) => select('delete', event)">{{ copy("Delete") }}</MenuItem>
        </template>
      </MenuContent>
    </Menu>
    <EventCalendarRemoveConfirm
      v-if="removing && !inlineRemove" :state="state" :model="model" :anchor="anchor" :return-to="moreButton"
      @cancel="refocus"
    />
  </div>
</template>
