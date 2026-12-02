<script lang="ts">
// Several open at once
// Pass `multiple` to let items open independently, and `defaultValue` to choose which start open.

import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
</script>

<Accordion multiple defaultValue={["account", "billing"]} class="max-w-[420px]">
  <AccordionItem value="account">
    <AccordionHeader>
      <AccordionTrigger>Account</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <p>Change your name, email and password.</p>
    </AccordionPanel>
  </AccordionItem>
  <AccordionItem value="billing">
    <AccordionHeader>
      <AccordionTrigger>Billing</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <p>Update your card and download invoices.</p>
    </AccordionPanel>
  </AccordionItem>
  <AccordionItem value="danger">
    <AccordionHeader>
      <AccordionTrigger>Delete account</AccordionTrigger>
    </AccordionHeader>
    <AccordionPanel>
      <p>This removes everything, and can't be undone.</p>
    </AccordionPanel>
  </AccordionItem>
</Accordion>
