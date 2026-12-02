<script lang="ts">
import { Meter, MeterIndicator, MeterLabel, MeterTrack, MeterValue } from "$lib/components/keyframery/meter"
</script>

<Meter value={64}>
  <MeterLabel>Battery</MeterLabel>
  <MeterValue />
  <MeterTrack>
    <MeterIndicator />
  </MeterTrack>
</Meter>
