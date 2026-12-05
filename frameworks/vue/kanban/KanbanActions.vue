<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanActionsProps = PartProps<typeof parts.Actions>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanActionsProps>()
defineSlots<InstanceType<typeof parts.Actions>["$slots"]>()
const attrs = useAttrs()
const Part = parts.Actions
</script>

<template>
  <Part v-bind="partAttrs(classes.Actions, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
