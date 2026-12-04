<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import type { ScheduleCell } from "@/components/keyframery/core/event-calendar-core"
import { parts } from "./parts"

export type EventCalendarResizeEndProps = PartProps<typeof parts.ResizeEnd>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string; eventId: string; cell: ScheduleCell } & /* @vue-ignore */ EventCalendarResizeEndProps>()
const slots = useSlots()
const Part = parts.ResizeEnd
</script>

<template>
  <Part v-bind="{ ...$attrs, ...props }">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
