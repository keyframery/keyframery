<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanInstructionsProps = PartProps<typeof parts.Instructions>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanInstructionsProps>()
defineSlots<InstanceType<typeof parts.Instructions>["$slots"]>()
const attrs = useAttrs()
const Part = parts.Instructions
</script>

<template>
  <Part v-bind="partAttrs(classes.Instructions, attrs)">
    <template #default="{ state }">
      <slot :state="state">{{ state.text }}</slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
