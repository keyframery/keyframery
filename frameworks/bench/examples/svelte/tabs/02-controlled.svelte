<script lang="ts">
// Controlled
// Pass `value` and `onValueChange`, for example to keep the tab in the URL.

import { Button } from "$lib/components/keyframery/button"
import { Tabs, TabsList, TabsPanel, TabsPanels, TabsTab } from "$lib/components/keyframery/tabs"

let tab = $state("details")

function setTab(next: typeof tab | ((previous: typeof tab) => typeof tab)) {
  tab = typeof next === "function" ? next(tab) : next
}
</script>

<Tabs value={tab} onValueChange={(v) => setTab(v ?? "details")} class="w-full max-w-[380px]">
  <TabsList aria-label="Checkout">
    <TabsTab value="details">Details</TabsTab>
    <TabsTab value="payment">Payment</TabsTab>
  </TabsList>
  <TabsPanels class="h-[90px] pt-1">
    <TabsPanel value="details">
      <Button size="sm" variant="primary" onclick={() => setTab("payment")}>Continue to payment</Button>
    </TabsPanel>
    <TabsPanel value="payment" class="text-[13px] text-muted-foreground">Card details go here.</TabsPanel>
  </TabsPanels>
</Tabs>
