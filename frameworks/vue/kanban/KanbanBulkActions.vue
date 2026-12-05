<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanBulkActionsProps = PartProps<typeof parts.BulkActions>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanBulkActionsProps>()
defineSlots<InstanceType<typeof parts.BulkActions>["$slots"]>()
const attrs = useAttrs()
const Part = parts.BulkActions
</script>

<template>
  <Part v-bind="partAttrs(classes.BulkActions, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
