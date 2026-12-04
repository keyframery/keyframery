<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarEmptyProps = PartProps<typeof parts.Empty>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ EventCalendarEmptyProps>()
const slots = useSlots()
const Part = parts.Empty
</script>

<template>
  <Part v-bind="$attrs">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
