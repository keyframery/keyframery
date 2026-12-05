<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanListProps = PartProps<typeof parts.List>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ KanbanListProps>()
defineSlots<InstanceType<typeof parts.List>["$slots"]>()
const attrs = useAttrs()
const Part = parts.List
</script>

<template>
  <Part :value="props.value" v-bind="partAttrs(classes.List, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
