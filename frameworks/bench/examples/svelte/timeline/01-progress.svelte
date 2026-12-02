<script lang="ts">
// Order progress
// Each item's `status` is complete, current or upcoming. Moving it on fills the connector and lights the next marker.

import { Button } from "$lib/components/keyframery/button"
import { Timeline, TimelineConnector, TimelineDescription, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from "$lib/components/keyframery/timeline"

const steps = [
  { title: "Ordered", time: "Mon 09:12", about: "Payment received" },
  { title: "Packed", time: "Mon 16:40", about: "At the warehouse in Leeds" },
  { title: "Out for delivery", time: "Wed", about: "With your local driver" },
  { title: "Delivered", time: "Wed", about: "Left with a neighbour" },
]

let current = $state(1)

function setCurrent(next: typeof current | ((previous: typeof current) => typeof current)) {
  current = typeof next === "function" ? next(current) : next
}
</script>

<div class="flex w-full max-w-[340px] flex-col gap-4">
  <Timeline aria-label="Delivery">
    {#each steps as step, i (step.title)}
      <TimelineItem status={i < current ? "complete" : i === current ? "current" : "upcoming"}>
        <TimelineMarker />
        <TimelineConnector />
        <TimelineTitle>{step.title}</TimelineTitle>
        <TimelineTime>{step.time}</TimelineTime>
        <TimelineDescription>{step.about}</TimelineDescription>
      </TimelineItem>
    {/each}
  </Timeline>
  <Button size="sm" class="self-start" onclick={() => setCurrent((c) => (c >= steps.length ? 0 : c + 1))}>{current >= steps.length ? "Start again" : "Next step"}</Button>
</div>
