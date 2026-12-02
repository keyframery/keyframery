<script lang="ts">
import {
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  DatePickerInput,
  DatePickerTrigger,
} from "$lib/components/keyframery/date-picker"
</script>

<DatePicker>
  <DatePickerField>
    <DatePickerInput aria-label="Date" />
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
