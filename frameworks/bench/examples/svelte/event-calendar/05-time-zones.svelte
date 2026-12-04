<script lang="ts">
// Time zones
// Show the same events in another time zone. Times follow the zone you pick, and the night the clocks change keeps its repeated hour.
  import { EventCalendar, type CalendarEvent } from "$lib/components/keyframery/event-calendar"
  import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "$lib/components/keyframery/select"
  import { clinicOptions } from "./fixtures"

  const events: CalendarEvent[] = [
    { id: "night-shift", title: "Night shift", allDay: true, start: "2026-11-01", end: "2026-11-02", categoryId: "team" },
    { id: "first-rounds", title: "Rounds before clock change", allDay: false, start: "2026-11-01T01:15:00-04:00", end: "2026-11-01T01:45:00-04:00", timeZone: "America/New_York", categoryId: "review" },
    { id: "second-rounds", title: "Rounds after clock change", allDay: false, start: "2026-11-01T01:15:00-05:00", end: "2026-11-01T01:45:00-05:00", timeZone: "America/New_York", categoryId: "consult" },
    { id: "remote-review", title: "Inter-site review", allDay: false, start: "2026-11-01T14:00:00+05:30", end: "2026-11-01T15:00:00+05:30", timeZone: "Asia/Kolkata", categoryId: "assessment" },
  ]
  const zones = [{ value: "America/New_York", label: "New York" }, { value: "Asia/Kolkata", label: "Kolkata" }]
  let timeZone = $state("America/New_York")
</script>

<div class="grid w-full gap-3">
  <div class="flex w-fit items-center gap-3 text-sm">
    <span id="display-zone">Display zone</span>
    <Select value={timeZone} items={zones} onValueChange={(zone) => { if (zone) timeZone = zone as string }}>
      <SelectTrigger aria-labelledby="display-zone" class="w-40"><SelectValue /></SelectTrigger>
      <SelectContent>
        {#each zones as zone (zone.value)}<SelectItem value={zone.value}><SelectItemText>{zone.label}</SelectItemText><SelectItemIndicator /></SelectItem>{/each}
      </SelectContent>
    </Select>
  </div>
  {#key timeZone}<EventCalendar label="Overnight care" defaultDate="2026-11-01" defaultView="day" locale="en-US"
    hourCycle="h23" {timeZone} initialNow="2026-11-01T06:15:00Z"
    initialScrollTime={timeZone === "Asia/Kolkata" ? "10:00" : "00:00"} defaultEvents={events} categories={clinicOptions.categories} />{/key}
</div>
