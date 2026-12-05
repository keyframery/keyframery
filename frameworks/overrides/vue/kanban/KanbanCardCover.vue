<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanCardCoverProps = PartProps<typeof parts.CardCover>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanCardCoverProps>()
defineSlots<InstanceType<typeof parts.CardCover>["$slots"]>()
const attrs = useAttrs()
const Part = parts.CardCover
</script>

<template>
  <Part v-bind="partAttrs(classes.CardCover, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
