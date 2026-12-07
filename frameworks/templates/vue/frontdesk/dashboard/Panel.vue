<script setup lang="ts">
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

defineOptions({ inheritAttrs: false })
withDefaults(defineProps<{ title: string; description?: string; class?: string; contentClass?: string }>(), { class: "" })
defineSlots<{ default(): unknown; action?(): unknown }>()
</script>

<template>
  <Card :class="`min-w-0 ${$props.class}`">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
        {{ title }}
      </CardTitle>
      <CardDescription v-if="description">{{ description }}</CardDescription>
      <CardAction v-if="$slots.action"><slot name="action" /></CardAction>
    </CardHeader>
    <CardContent :class="contentClass"><slot /></CardContent>
  </Card>
</template>
