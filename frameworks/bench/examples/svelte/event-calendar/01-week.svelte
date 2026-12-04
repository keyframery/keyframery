<script lang="ts">
// Week
// A clinic's week by the hour, with all-day events on a shelf above and the time now marked across today.
  import { EventCalendar } from "$lib/components/keyframery/event-calendar"
  import { clinicOptions } from "./fixtures"
</script>

<EventCalendar {...clinicOptions} />
