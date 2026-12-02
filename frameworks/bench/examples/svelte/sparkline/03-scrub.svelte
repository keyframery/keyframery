<script lang="ts">
// Read the point under the pointer
// `onActiveIndexChange` tells you which point someone is reading, by pointer or arrow keys, so a headline can follow it.

import { Roll, Sparkline } from "$lib/components/keyframery/sparkline"

const revenue = [4210, 4480, 4390, 4720, 5010, 4880, 5240, 5530, 5410, 5860, 6020, 6310]

const months = ["Dec", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"]

const money = (v: number) => `$${v.toLocaleString("en-US")}`

let index = $state<number | null>(null)

function setIndex(next: typeof index | ((previous: typeof index) => typeof index)) {
  index = typeof next === "function" ? next(index) : next
}

let at = $derived(index ?? revenue.length - 1)
</script>

<div class="grid w-full max-w-[280px] gap-2">
  <div class="text-[13px] text-muted-foreground">{months[at]} revenue</div>
  <div class="text-[24px] leading-none font-semibold tracking-tight">
    <Roll text={money(revenue[at])} />
  </div>
  <Sparkline type="area" data={revenue} labels={months} label="Revenue" period="last 12 months" formatValue={money} onActiveIndexChange={setIndex} />
</div>
