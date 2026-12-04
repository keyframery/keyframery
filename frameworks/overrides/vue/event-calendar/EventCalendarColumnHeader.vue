<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarColumnHeaderProps = PartProps<typeof parts.ColumnHeader>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ EventCalendarColumnHeaderProps>()
const slots = useSlots()
const Part = parts.ColumnHeader
</script>

<template>
  <Part v-bind="{ ...$attrs, ...props }">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
