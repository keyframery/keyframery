<script lang="ts">
// Dense week
// A busy week. Overlapping appointments share the hour side by side, and an hour with more than four shows how many more.
  import { EventCalendar } from "$lib/components/keyframery/event-calendar"
  import { clinicOptions, denseEvents } from "./fixtures"
</script>

<EventCalendar {...clinicOptions} label="Outpatient appointments" defaultEvents={denseEvents}
  defaultSelectedEventId={null} timeEventLimit={4} />
