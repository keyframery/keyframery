<script lang="ts">
// Controlled
// Pass `value` and `onValueChange` to open items from your own state.

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
import { Button } from "$lib/components/keyframery/button"

const steps = ["Details", "Delivery", "Payment"]

let open = $state.raw<string[]>(["Details"])

function setOpen(next: typeof open | ((previous: typeof open) => typeof open)) {
  open = typeof next === "function" ? next(open) : next
}

const next = () => {
    const i = steps.indexOf(open[0] ?? "")
    setOpen([steps[(i + 1) % steps.length]])
  }
</script>

<div class="w-full max-w-[420px] space-y-3">
  <Accordion value={open} onValueChange={setOpen} class="w-full">
    {#each steps as step (step)}
      <AccordionItem value={step}>
        <AccordionHeader>
          <AccordionTrigger>{step}</AccordionTrigger>
        </AccordionHeader>
        <AccordionPanel>
          <p>Fill in your {step.toLowerCase()} here.</p>
        </AccordionPanel>
      </AccordionItem>
    {/each}
  </Accordion>
  <Button size="sm" onclick={next}>Next step</Button>
</div>
