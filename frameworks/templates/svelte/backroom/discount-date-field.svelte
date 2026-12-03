<script lang="ts">
  import { CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious, DatePicker, DatePickerContent, DatePickerField, DatePickerInput, DatePickerTrigger } from "$lib/components/keyframery/date-picker"

  let { label, value, onChange, min }: { label: string; value: string | null; onChange: (value: string | null) => void; min?: string } = $props()
</script>

<DatePicker value={value} min={min} onValueChange={(v) => onChange(typeof v === "string" ? v : null)}>
  <DatePickerField>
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
