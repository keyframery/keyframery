<script lang="ts">
import { Trace, TraceIcon, TraceLine, TraceTitle } from "$lib/components/keyframery/trace"
</script>

<Trace>
  <TraceLine>
    <TraceIcon />
    <TraceTitle>Read the order history</TraceTitle>
  </TraceLine>
  <TraceLine status="running">
    <TraceIcon />
    <TraceTitle>Drafting the refund email</TraceTitle>
  </TraceLine>
</Trace>
