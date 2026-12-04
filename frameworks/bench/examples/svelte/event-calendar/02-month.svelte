<script lang="ts">
// Month
// An editorial calendar by month. A day with more events than fit shows how many more.
  import { EventCalendar } from "$lib/components/keyframery/event-calendar"
  import { editorialOptions } from "./fixtures"
</script>

<EventCalendar {...editorialOptions} />
