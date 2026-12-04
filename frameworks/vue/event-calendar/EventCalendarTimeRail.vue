<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarTimeRailProps = PartProps<typeof parts.TimeRail>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ EventCalendarTimeRailProps>()
const slots = useSlots()
const Part = parts.TimeRail
</script>

<template>
  <Part v-bind="$attrs">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
