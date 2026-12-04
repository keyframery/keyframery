<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarCellProps = PartProps<typeof parts.Cell>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ value: string; row: number; col: number; date: string; instant?: number; unavailable?: boolean } & /* @vue-ignore */ EventCalendarCellProps>(), { unavailable: undefined })
const slots = useSlots()
const Part = parts.Cell
</script>

<template>
  <Part v-bind="{ ...$attrs, ...props }">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
