<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarMoreProps = PartProps<typeof parts.More>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string; date: string; ids: readonly string[] } & /* @vue-ignore */ EventCalendarMoreProps>()
const slots = useSlots()
const Part = parts.More
</script>

<template>
  <Part v-bind="{ ...$attrs, ...props }">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
