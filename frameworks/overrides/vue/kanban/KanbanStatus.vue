<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanStatusProps = PartProps<typeof parts.Status>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanStatusProps>()
defineSlots<InstanceType<typeof parts.Status>["$slots"]>()
const attrs = useAttrs()
const Part = parts.Status
</script>

<template>
  <Part v-bind="partAttrs(classes.Status, attrs)">
    <template #default="{ state }">
      <slot :state="state">{{ state.text }}</slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
