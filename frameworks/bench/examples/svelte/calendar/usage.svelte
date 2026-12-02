<script lang="ts">
import { Calendar, CalendarGrid, CalendarHeader, CalendarHeading, CalendarNext, CalendarPrevious } from "$lib/components/keyframery/calendar"
</script>

<Calendar aria-label="Date">
  <CalendarHeader>
    <CalendarPrevious />
    <CalendarHeading />
    <CalendarNext />
  </CalendarHeader>
  <CalendarGrid />
</Calendar>
