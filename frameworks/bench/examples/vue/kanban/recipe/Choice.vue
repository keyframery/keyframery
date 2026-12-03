<script setup lang="ts">
import { Select, SelectContent, SelectItem, SelectItemText, SelectTrigger, SelectValue } from "@/components/keyframery/select"

defineProps<{ name: string; value: string; items: { id: string; title: string }[] }>()
const emit = defineEmits<{ change: [value: string] }>()
</script>

<template>
  <Select :value="value" :items="items.map(({ id, title }) => ({ value: id, label: title }))" @value-change="(next) => typeof next === 'string' && emit('change', next)">
    <SelectTrigger :aria-label="name" class="min-w-0"><SelectValue /></SelectTrigger>
    <SelectContent>
      <SelectItem v-for="item in items" :key="item.id" :value="item.id"><SelectItemText>{{ item.title }}</SelectItemText></SelectItem>
    </SelectContent>
  </Select>
</template>
