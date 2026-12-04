<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import type { ScheduleCell } from "@/components/keyframery/core/event-calendar-core"
import { parts } from "./parts"

export type EventCalendarResizeStartProps = PartProps<typeof parts.ResizeStart>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string; eventId: string; cell: ScheduleCell } & /* @vue-ignore */ EventCalendarResizeStartProps>()
const slots = useSlots()
const Part = parts.ResizeStart
</script>

<template>
  <Part v-bind="{ ...$attrs, ...props }">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
