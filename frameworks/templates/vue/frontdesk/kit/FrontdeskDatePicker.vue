<script setup lang="ts">
import { computed } from "vue"

import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
  DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/keyframery/date-picker"

import { date, fill, localeForLanguage } from "../format"
import { useLanguage } from "../i18n"

defineProps<{ label: string; value: string | null; min?: string; fieldClassName?: string }>()
const emit = defineEmits<{ change: [value: string | null] }>()
const labels = {
  en: { choose: "Choose date", selected: "Choose date, {date}", previous: "Previous month", next: "Next month" },
  es: { choose: "Elegir fecha", selected: "Elegir fecha, {date}", previous: "Mes anterior", next: "Mes siguiente" },
  ar: { choose: "اختيار التاريخ", selected: "اختيار التاريخ، {date}", previous: "الشهر السابق", next: "الشهر التالي" },
}
const language = useLanguage()
const copy = computed(() => labels[language.value])
function changed(next: unknown) {
  emit("change", typeof next === "string" ? next : null)
}
</script>

<template>
  <DatePicker :locale="localeForLanguage(language)" :weekday-format="language === 'ar' ? 'narrow' : undefined"
    :value="value" :min="min" @value-change="changed"
  >
    <DatePickerField :class="fieldClassName">
      <DatePickerInput :aria-label="label" />
      <DatePickerTrigger :aria-label="value ? fill(copy.selected, { date: date(value, language) }) : copy.choose" />
    </DatePickerField>
    <DatePickerContent :aria-label="copy.choose">
      <CalendarHeader>
        <CalendarPrevious :aria-label="copy.previous" />
        <CalendarHeading />
        <CalendarNext :aria-label="copy.next" />
      </CalendarHeader>
      <CalendarGrid />
    </DatePickerContent>
  </DatePicker>
</template>
