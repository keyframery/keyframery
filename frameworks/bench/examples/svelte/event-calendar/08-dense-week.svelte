<script lang="ts">
  import { EventCalendar } from "$lib/components/keyframery/event-calendar"
  import { clinicOptions, denseEvents } from "./fixtures"
</script>

<EventCalendar {...clinicOptions} label="Outpatient appointments" defaultEvents={denseEvents}
  defaultSelectedEventId={null} timeEventLimit={4} />
