<script setup lang="ts">
import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger, type DatePickerValue } from "@/components/keyframery/date-picker"

import { useLanguage } from "../i18n"
import { useProjectsT } from "../projects-strings"

defineOptions({ inheritAttrs: false })
defineProps<{ label: string; value: string | null }>()
const emit = defineEmits<{ "update:value": [value: string | null] }>()
const language = useLanguage()
const t = useProjectsT()
</script>

<template>
  <DatePicker :locale="language" :value="value" @update:value="(next: DatePickerValue) => emit('update:value', typeof next === 'string' ? next : null)">
    <DatePickerField>
      <DatePickerInput :aria-label="label" />
      <DatePickerTrigger :aria-label="t('Open date picker')" />
    </DatePickerField>
    <DatePickerContent :aria-label="label">
      <CalendarHeader>
        <CalendarPrevious :aria-label="t('Previous month')" />
        <CalendarHeading />
        <CalendarNext :aria-label="t('Next month')" />
      </CalendarHeader>
      <CalendarGrid />
    </DatePickerContent>
  </DatePicker>
</template>
