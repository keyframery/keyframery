<script lang="ts">
// Basic
// One item open at a time. Opening another closes the first.

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"

const faqs = [
  { value: "shipping", q: "How long does shipping take?", a: "Two to four working days in the UK, a week to the rest of Europe." },
  { value: "returns", q: "Can I return it?", a: "Yes, within 30 days of delivery. Returns are free." },
  { value: "warranty", q: "Is there a warranty?", a: "Two years on everything, covering parts and labour." },
]
</script>

<Accordion class="max-w-[420px]">
  {#each faqs as faq (faq.value)}
    <AccordionItem value={faq.value}>
      <AccordionHeader>
        <AccordionTrigger>{faq.q}</AccordionTrigger>
      </AccordionHeader>
      <AccordionPanel>
        <p>{faq.a}</p>
      </AccordionPanel>
    </AccordionItem>
  {/each}
</Accordion>
