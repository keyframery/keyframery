"use client"

import {
  CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious,
  DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger,
} from "@/components/ui/date-picker"

export function CrmDatePicker({ label, value, onChange }: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
}) {
  return (
    <DatePicker value={value} onValueChange={(date) => onChange(typeof date === "string" ? date : null)}>
      <DatePickerField className="w-full">
        <DatePickerInput aria-label={label} />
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
  )
}
