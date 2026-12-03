<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanEmptyProps = PartProps<typeof parts.Empty>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanEmptyProps>()
defineSlots<InstanceType<typeof parts.Empty>["$slots"]>()
const attrs = useAttrs()
const Part = parts.Empty
</script>

<template>
  <Part v-bind="partAttrs(classes.Empty, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
