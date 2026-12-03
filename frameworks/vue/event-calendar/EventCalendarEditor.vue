<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type EventCalendarEditorProps = PartProps<typeof parts.Editor>
</script>

<script setup lang="ts">
import { useSlots } from "vue"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ EventCalendarEditorProps>()
const slots = useSlots()
const Part = parts.Editor
</script>

<template>
  <Part v-bind="$attrs">
    <template v-for="name in Object.keys(slots)" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Part>
</template>
