<script lang="ts">
// Nested spans
// Give an item `children` for a trace. `visibleWaterfallRows` lists the rows, and `WaterfallIndicator` folds a span open and shut.

import {
  Waterfall,
  WaterfallAxis,
  WaterfallBar,
  WaterfallColumnHeader,
  type WaterfallData,
  WaterfallHeaderRow,
  WaterfallIndicator,
  WaterfallRow,
  WaterfallRowHeader,
  visibleWaterfallRows,
} from "$lib/components/keyframery/waterfall"

const trace: WaterfallData = [
  {
    value: "request",
    label: "GET /checkout",
    start: 0,
    duration: 620,
    children: [
      { value: "auth", label: "auth", start: 10, duration: 80 },
      { value: "cart", label: "load cart", start: 100, duration: 220 },
      { value: "render", label: "render", start: 330, duration: 280 },
    ],
  },
]

const rows = visibleWaterfallRows(trace, ["request"])
</script>

<Waterfall aria-label="Trace" items={trace} defaultExpanded={["request"]} class="w-full max-w-[480px] grid-cols-[130px_minmax(0,1fr)]">
  <WaterfallHeaderRow>
    <WaterfallColumnHeader>Span</WaterfallColumnHeader>
    <WaterfallColumnHeader aria-label="Timeline">
      <WaterfallAxis maxTicks={4} />
    </WaterfallColumnHeader>
  </WaterfallHeaderRow>
  {#each rows as { item } (item.value)}
    <WaterfallRow value={item.value}>
      <WaterfallRowHeader>
        {#if item.children}
          <WaterfallIndicator />
        {/if}
        {item.label}
      </WaterfallRowHeader>
      <WaterfallBar />
    </WaterfallRow>
  {/each}
</Waterfall>
