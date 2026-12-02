<script lang="ts">
import { Timeline, TimelineConnector, TimelineItem, TimelineMarker, TimelineTitle } from "$lib/components/keyframery/timeline"
</script>

<Timeline aria-label="Order">
  <TimelineItem status="complete">
    <TimelineMarker />
    <TimelineConnector />
    <TimelineTitle>Ordered</TimelineTitle>
  </TimelineItem>
  <TimelineItem status="current">
    <TimelineMarker />
    <TimelineTitle>Shipped</TimelineTitle>
  </TimelineItem>
</Timeline>
