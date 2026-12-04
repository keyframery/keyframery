<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarFiltersTriggerProps = PartProps<typeof parts.FiltersTrigger>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ EventCalendarFiltersTriggerProps>()
const slots = useSlots()
const Part = parts.FiltersTrigger
</script>

<template>
  <Part v-bind="$attrs">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
