<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanColumnReasonProps = PartProps<typeof parts.ColumnReason>
</script>

<script setup lang="ts">
import { computed, defineComponent, h, useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
const props = defineProps<{ value: string } & /* @vue-ignore */ KanbanColumnReasonProps>()
defineSlots<InstanceType<typeof parts.ColumnReason>["$slots"]>()
const attrs = useAttrs()
const Part = parts.ColumnReason
const HeldReason = defineComponent({
  props: { text: { type: String, required: true } },
  setup(props) {
    const retained = computed<string>(previous => props.text || previous || "")
    return () => h("span", [h("span", retained.value)])
  },
})
</script>

<template>
  <Part :value="props.value" v-bind="partAttrs(classes.ColumnReason, attrs)">
    <template #default="{ state }">
      <slot :state="state"><HeldReason :text="state.text" /></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
