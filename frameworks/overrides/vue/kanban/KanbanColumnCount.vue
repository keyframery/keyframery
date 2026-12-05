<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanColumnCountProps = PartProps<typeof parts.ColumnCount>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { Roll } from "@/components/keyframery/badge"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ KanbanColumnCountProps>()
defineSlots<InstanceType<typeof parts.ColumnCount>["$slots"]>()
const attrs = useAttrs()
const Part = parts.ColumnCount
</script>

<template>
  <Part :value="props.value" v-bind="partAttrs(classes.ColumnCount, attrs)">
    <template #default="{ state }">
      <slot :state="state"><span class="sr-only">{{ state.text }}</span><Roll :text="state.text" class="[mask-image:none]" /></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
