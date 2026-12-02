<script lang="ts">
// Basic
// Type a date or pick one from the calendar. The hint shows the format the field expects.

import {
  CalendarGrid,
  CalendarHeader,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  DatePicker,
  DatePickerContent,
  DatePickerField,
  DatePickerHint,
  DatePickerInput,
  DatePickerTrigger,
} from "$lib/components/keyframery/date-picker"
</script>

<div class="flex w-full max-w-[280px] flex-col gap-1.5">
  <label for="due" class="text-[13px] font-medium">Due date</label>
  <DatePicker>
    <DatePickerField>
      <DatePickerInput id="due" />
      <DatePickerTrigger />
    </DatePickerField>
    <DatePickerHint>
      {#snippet children(state)}
        {`Like ${state.example}`}
      {/snippet}
    </DatePickerHint>
    <DatePickerContent>
      <CalendarHeader>
        <CalendarPrevious />
        <CalendarHeading />
        <CalendarNext />
      </CalendarHeader>
      <CalendarGrid />
    </DatePickerContent>
  </DatePicker>
</div>
