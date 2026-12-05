<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanCardMetaProps = PartProps<typeof parts.CardMeta>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanCardMetaProps>()
defineSlots<InstanceType<typeof parts.CardMeta>["$slots"]>()
const attrs = useAttrs()
const Part = parts.CardMeta
</script>

<template>
  <Part v-bind="partAttrs(classes.CardMeta, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
