<script lang="ts">
import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
</script>

<SegmentedControl aria-label="View" defaultValue="list">
  <SegmentedControlItem value="list">List</SegmentedControlItem>
  <SegmentedControlItem value="grid">Grid</SegmentedControlItem>
</SegmentedControl>
