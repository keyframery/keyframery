<script setup lang="ts">
import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"

defineProps<{ name: string; value: string; disabled?: boolean; virtualFocus?: boolean; items: { id: string; title: string; disabled?: boolean; label?: string }[] }>()
const emit = defineEmits<{ change: [value: string] }>()
defineSlots<{ value?: () => unknown }>()
</script>

<template>
  <Select :value="value" :disabled="disabled" :virtual-focus="virtualFocus || undefined"
    :items="items.map(({ id, title, disabled }) => ({ value: id, label: title, disabled }))"
    @value-change="(next) => typeof next === 'string' && emit('change', next)">
    <SelectTrigger :aria-label="name" class="w-full min-w-0">
      <SelectValue>
        <template v-if="$slots.value" #render="{ props }"><span v-bind="props"><slot name="value" /></span></template>
      </SelectValue>
    </SelectTrigger>
    <SelectContent>
      <SelectItem v-for="item in items" :key="item.id" :value="item.id" :disabled="item.disabled">
        <span v-if="item.label" :data-kanban-label-dot="item.label.toLowerCase()" aria-hidden="true" />
        <SelectItemText>{{ item.title }}</SelectItemText>
      </SelectItem>
    </SelectContent>
  </Select>
</template>
