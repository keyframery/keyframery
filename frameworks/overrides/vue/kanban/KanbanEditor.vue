<script lang="ts">
import type { PartProps } from "@/lib/keyframery"
import { parts } from "./parts"

export type KanbanEditorProps = PartProps<typeof parts.Editor>
</script>

<script setup lang="ts">
import { useAttrs } from "vue"
import { classes, partAttrs } from "./parts"

defineOptions({ inheritAttrs: false })
defineProps</* @vue-ignore */ KanbanEditorProps>()
defineSlots<InstanceType<typeof parts.Editor>["$slots"]>()
const attrs = useAttrs()
const Part = parts.Editor
</script>

<template>
  <Part v-bind="partAttrs(classes.Editor, attrs)">
    <template #default="{ state }">
      <slot :state="state"></slot>
    </template>
    <template v-if="$slots.render" #render="scope">
      <slot name="render" v-bind="scope" />
    </template>
  </Part>
</template>
