<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanColumnHeaderProps = PartProps<typeof parts.ColumnHeader>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ KanbanColumnHeaderProps>()
defineSlots<InstanceType<typeof parts.ColumnHeader>["$slots"]>()
const attrs = useAttrs()
const Part = parts.ColumnHeader
</script>

<template>
  <Part :value="props.value" v-bind="partAttrs(classes.ColumnHeader, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
