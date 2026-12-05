<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanAddTriggerProps = PartProps<typeof parts.AddTrigger>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ kind: "card" | "column" } & /* @vue-ignore */ KanbanAddTriggerProps>()
defineSlots<InstanceType<typeof parts.AddTrigger>["$slots"]>()
const attrs = useAttrs()
const Part = parts.AddTrigger
</script>

<template>
  <Part :kind="props.kind" v-bind="partAttrs(classes.AddTrigger, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
