<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarViewportProps = PartProps<typeof parts.Viewport>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ EventCalendarViewportProps>()
const slots = useSlots()
const Part = parts.Viewport
</script>

<template>
  <Part v-bind="$attrs">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
