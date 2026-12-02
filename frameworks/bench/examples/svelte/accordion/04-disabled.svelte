<script lang="ts">
// Disabled item
// Pass `disabled` to an item to keep it shut.

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
</script>

<Accordion class="max-w-[420px]">
  <AccordionItem value="free">
    <AccordionHeader>
      <AccordionTrigger>Free plan</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <p>Three projects and one member.</p>
    </AccordionPanel>
  </AccordionItem>
  <AccordionItem value="team" disabled>
    <AccordionHeader>
      <AccordionTrigger>Team plan (coming soon)</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <p>Unlimited projects and members.</p>
    </AccordionPanel>
  </AccordionItem>
</Accordion>
