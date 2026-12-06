"use client"

import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
  DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/ui/date-picker"

import { date, fill, localeForLanguage } from "./format"
import { useLanguage, type Language } from "./i18n"

const labels = {
  en: { choose: "Choose date", selected: "Choose date, {date}", previous: "Previous month", next: "Next month" },
  es: { choose: "Elegir fecha", selected: "Elegir fecha, {date}", previous: "Mes anterior", next: "Mes siguiente" },
  ar: { choose: "اختيار التاريخ", selected: "اختيار التاريخ، {date}", previous: "الشهر السابق", next: "الشهر التالي" },
} satisfies Record<Language, Record<string, string>>

export function FrontdeskDatePicker({ label, value, onChange, min, fieldClassName }: {
  label: string
  value: string | null
  onChange: (date: string | null) => void
  min?: string
  fieldClassName?: string
}) {
  const language = useLanguage()
  const copy = labels[language]
  return (
    <DatePicker
      locale={localeForLanguage(language)}
      weekdayFormat={language === "ar" ? "narrow" : undefined}
      value={value}
      min={min}
      onValueChange={(next) => onChange(typeof next === "string" ? next : null)}
    >
      <DatePickerField className={fieldClassName}>
        <DatePickerInput aria-label={label} />
        <DatePickerTrigger aria-label={value ? fill(copy.selected, { date: date(value, language) }) : copy.choose} />
      </DatePickerField>
      <DatePickerContent aria-label={copy.choose}>
        <CalendarHeader>
          <CalendarPrevious aria-label={copy.previous} />
          <CalendarHeading />
          <CalendarNext aria-label={copy.next} />
        </CalendarHeader>
        <CalendarGrid />
      </DatePickerContent>
    </DatePicker>
  )
}
