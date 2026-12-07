<script setup lang="ts">
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

withDefaults(defineProps<{ title?: string; description?: string; contentClassName?: string; level?: 2 | 3 }>(), { level: 2 })
</script>

<template>
  <Card class="min-w-0">
    <CardHeader>
      <CardTitle>
        <template #render="{ props, children }">
          <component :is="level === 2 ? 'h2' : 'h3'" v-bind="props"><component :is="children" /></component>
        </template>
        <slot name="title">{{ title }}</slot>
      </CardTitle>
      <CardDescription v-if="description || $slots.description"><slot name="description">{{ description }}</slot></CardDescription>
      <CardAction v-if="$slots.action"><slot name="action" /></CardAction>
    </CardHeader>
    <CardContent :class="contentClassName"><slot /></CardContent>
  </Card>
</template>
