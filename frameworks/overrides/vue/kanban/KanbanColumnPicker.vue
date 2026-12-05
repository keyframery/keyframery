<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanColumnPickerProps = PartProps<typeof parts.ColumnPicker>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanColumnPickerProps>()
defineSlots<InstanceType<typeof parts.ColumnPicker>["$slots"]>()
const attrs = useAttrs()
const Part = parts.ColumnPicker
</script>

<template>
  <Part v-bind="partAttrs(classes.ColumnPicker, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
