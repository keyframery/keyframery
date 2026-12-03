<script lang="ts">
  import { CircleHelp, Keyboard, LifeBuoy, Search } from "@lucide/svelte"

  import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "$lib/components/keyframery/accordion"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { Choice, icon, LabelledField, pageStack, PageHeader } from "./kit"
  import { useShellState } from "./shell-state.svelte"
  import { me, toaster, useStore } from "./store.svelte"

  const FAQ: { topic: string; items: { q: string; a: string }[] }[] = [
    {
      topic: "Orders",
      items: [
        { q: "How do I send an order?", a: "Open the order and press Fulfil order. Enter the tracking number from the label, and the customer gets an email with the link. Several at once: select them in Orders and choose Fulfil." },
        { q: "How do refunds work?", a: "Press Refund on the order and choose how much. The money reaches the customer's card in 5 to 10 days. A refunded order stays in your reports, net of the refund." },
        { q: "Can I take an order by phone?", a: "Yes. Orders › Create order walks you through the customer, the prints, shipping and payment. Mark it paid, or send an invoice due in 30 days." },
      ],
    },
    {
      topic: "Products",
      items: [
        { q: "How do I add a new print?", a: "Products › Add product. Give it a name and a photo, choose the sizes and finishes, and save it as a draft. Publish it when it's ready to sell." },
        { q: "What does running low mean?", a: "A size or frame at or under the low-stock level, 3 by default. Change it in Settings › Notifications." },
      ],
    },
    {
      topic: "Customers and messages",
      items: [
        { q: "Where do customer emails go?", a: "Into the Inbox, when Gmail is connected in Apps. Your replies go from hello@ and land in the same conversation." },
        { q: "What are saved replies?", a: "Answers you send often, like shipping times. Choose Saved replies under the reply box to drop one in, then edit it before sending." },
      ],
    },
    {
      topic: "Your account",
      items: [
        { q: "How do I add someone to the team?", a: "Settings › Team and roles › Invite. Staff can handle orders, products and customers; only the owner sees billing." },
        { q: "Can AI assistants use Backroom?", a: "Yes. Every page can be read and used through UI SDK's agent bridge. Anything that moves money or removes something asks you first." },
      ],
    },
  ]

  const topics = [...FAQ.map((g) => ({ value: g.topic, label: g.topic })), { value: "Billing", label: "Billing" }, { value: "Something else", label: "Something else" }]
  const store = useStore()
  const { setOpen } = useShellState()
  let query = $state("")
  let topic = $state("Orders")
  let message = $state("")
  let error = $state<string | null>(null)
  const q = $derived(query.trim().toLowerCase())
  const groups = $derived(FAQ.map((g) => ({ ...g, items: g.items.filter((i) => !q || `${i.q} ${i.a}`.toLowerCase().includes(q)) })).filter((g) => g.items.length))

  function submit(event: SubmitEvent) {
    event.preventDefault()
    if (message.trim().length < 10) {
      error = "Tell us a little more, so we can help the first time."
      return
    }
    toaster.success("Message sent to support", { description: `We'll reply to ${me(store.state)?.email} within a working day.` })
    message = ""
  }
</script>

<div class={pageStack}>
  <PageHeader title="Help" description="Answers to what people ask most, and a way to reach us." />
  <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
    <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
      <div class="relative">
        <Search {...icon} class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input aria-label="Search help" placeholder="Search for an answer" value={query} class="h-10 ps-9" onValueChange={(value) => { query = value }} />
      </div>
      {#if groups.length}
        {#each groups as group (group.topic)}
          <Card>
            <CardHeader><CardTitle>{group.topic}</CardTitle></CardHeader>
            <CardContent>
              {#key q}
                <Accordion multiple={!!q} defaultValue={q ? group.items.map((i) => i.q) : undefined}>
                  {#each group.items as item (item.q)}
                    <AccordionItem value={item.q}>
                      <AccordionHeader><AccordionTrigger>{item.q}</AccordionTrigger></AccordionHeader>
                      <AccordionPanel>
                        <p class="text-[13px] leading-relaxed text-muted-foreground">{item.a}</p>
                      </AccordionPanel>
                    </AccordionItem>
                  {/each}
                </Accordion>
              {/key}
            </CardContent>
          </Card>
        {/each}
      {:else}
        <Empty class="py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon"><CircleHelp {...icon} /></EmptyMedia>
            <EmptyTitle>No answer for "{query}"</EmptyTitle>
            <EmptyDescription>Ask us with the form; a person replies within a working day.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      {/if}
    </div>
    <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
      <Card>
        <form novalidate class="flex flex-col gap-[inherit]" onsubmit={submit}>
          <CardHeader>
            <CardTitle class="flex items-center gap-2">
              <LifeBuoy {...icon} />
              Ask support
            </CardTitle>
            <CardDescription>A person replies within a working day, Monday to Friday.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <LabelledField label="About">
              <Choice label="About" value={topic} onChange={(value) => { topic = value }} options={topics} />
            </LabelledField>
            <LabelledField label="Message" {error}>
              <Textarea rows={5} value={message} placeholder="What happened, and what you expected" onValueChange={(value) => {
                message = value
                error = null
              }} />
            </LabelledField>
          </CardContent>
          <CardFooter class="justify-end">
            <Button variant="primary" type="submit">Send</Button>
          </CardFooter>
        </form>
      </Card>
      <Card>
        <CardContent class="flex items-center justify-between gap-3">
          <span class="flex items-center gap-2.5 text-[13px]">
            <Keyboard {...icon} class="text-muted-foreground" />
            Keyboard shortcuts
          </span>
          <Button size="sm" onclick={() => setOpen("shortcuts", true)}>Show</Button>
        </CardContent>
      </Card>
    </div>
  </div>
</div>
