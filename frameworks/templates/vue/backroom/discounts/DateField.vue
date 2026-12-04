<script setup lang="ts">
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger, type DatePickerValue } from "@/components/keyframery/date-picker"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string | null; min?: string }>()
const emit = defineEmits<{ "update:value": [value: string | null] }>()
</script>

<template>
  <DatePicker :value="value" :min="min" @update:value="(next: DatePickerValue) => emit('update:value', typeof next === 'string' ? next : null)">
    <DatePickerField>
      <DatePickerInput :aria-label="label" />
      <DatePickerTrigger />
    </DatePickerField>
    <DatePickerContent>
      <CalendarHeader>
        <CalendarPrevious />
        <CalendarHeading />
        <CalendarNext />
      </CalendarHeader>
      <CalendarGrid />
    </DatePickerContent>
  </DatePicker>
</template>
