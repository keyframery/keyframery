<script lang="ts">
  import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
  import { Card } from "$lib/components/keyframery/card"

  import type { Faq } from "./data"
  import { useLanguage } from "./i18n"

  let { questions, initialQuestion }: { questions: Faq[]; initialQuestion?: string } = $props()
  const language = useLanguage()
</script>

<Card lang={language() === "en" ? undefined : "en"} class="block px-4 py-1 sm:px-6">
  {#key initialQuestion}
    <Accordion defaultValue={initialQuestion ? [initialQuestion] : undefined} collapsible multiple keepMounted>
      {#each questions as faq (faq.id)}
        <AccordionItem value={faq.id}>
          <AccordionHeader>
            {#snippet render({ props, state, children })}<h3 {...props}>{@render children?.(state)}</h3>{/snippet}
            <AccordionTrigger class="text-start">{faq.question}</AccordionTrigger>
          </AccordionHeader>
          <AccordionPanel class="max-w-[72ch] *:pe-10 *:ps-0"><p>{faq.answer}</p></AccordionPanel>
        </AccordionItem>
      {/each}
    </Accordion>
  {/key}
</Card>
