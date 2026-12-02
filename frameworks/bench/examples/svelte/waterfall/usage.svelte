<script lang="ts">
import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallColumnHeader,
  WaterfallHeaderRow,
  WaterfallRow,
  WaterfallRowHeader,
} from "$lib/components/keyframery/waterfall"

const items = [{ value: "html", label: "index.html", start: 0, duration: 120 }]
</script>

<Waterfall aria-label="Requests" items={items}>
  <WaterfallHeaderRow>
    <WaterfallColumnHeader>Request</WaterfallColumnHeader>
    <WaterfallColumnHeader>
      <WaterfallAxis />
    </WaterfallColumnHeader>
  </WaterfallHeaderRow>
  <WaterfallRow value="html">
    <WaterfallRowHeader>index.html</WaterfallRowHeader>
    <WaterfallBar />
  </WaterfallRow>
</Waterfall>
