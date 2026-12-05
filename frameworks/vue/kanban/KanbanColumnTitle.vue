<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanColumnTitleProps = PartProps<typeof parts.ColumnTitle>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ KanbanColumnTitleProps>()
defineSlots<InstanceType<typeof parts.ColumnTitle>["$slots"]>()
const attrs = useAttrs()
const Part = parts.ColumnTitle
</script>

<template>
  <Part :value="props.value" v-bind="partAttrs(classes.ColumnTitle, attrs)">
    <template #default="{ state }">
      <slot :state="state">{{ state.text }}</slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
