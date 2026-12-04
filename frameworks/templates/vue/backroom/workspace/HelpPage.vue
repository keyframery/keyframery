<script setup lang="ts">
import { computed, ref } from "vue"
import { CircleHelp, Keyboard, LifeBuoy, Search } from "@lucide/vue"
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from "@/components/keyframery/accordion"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import { Textarea } from "@/components/keyframery/textarea"
import { Choice, LabelledField, PageHeader, icon, pageStack } from "../kit"
import { useShellState } from "../shell-state"
import { me, useStore } from "../store"

defineOptions({ inheritAttrs: false })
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

const { state, toaster } = useStore()
const { setOpen } = useShellState()
const query = ref("")
const topic = ref("Orders")
const message = ref("")
const error = ref<string | null>(null)
const q = computed(() => query.value.trim().toLowerCase())
const groups = computed(() => FAQ
  .map((group) => ({ ...group, items: group.items.filter((item) => !q.value || `${item.q} ${item.a}`.toLowerCase().includes(q.value)) }))
  .filter((group) => group.items.length))
const topics = [...FAQ.map((group) => ({ value: group.topic, label: group.topic })), { value: "Billing", label: "Billing" }, { value: "Something else", label: "Something else" }]

function setMessage(value: string) {
  message.value = value
  error.value = null
}

function send() {
  if (message.value.trim().length < 10) {
    error.value = "Tell us a little more, so we can help the first time."
    return
  }
  toaster.success("Message sent to support", { description: `We'll reply to ${me(state)?.email} within a working day.` })
  message.value = ""
}
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Help" description="Answers to what people ask most, and a way to reach us." />
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <div class="relative">
          <Search v-bind="icon" class="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search help" placeholder="Search for an answer" v-model="query" class="h-10 ps-9" />
        </div>
        <template v-if="groups.length">
          <Card v-for="g in groups" :key="g.topic">
            <CardHeader>
              <CardTitle>{{ g.topic }}</CardTitle>
            </CardHeader>
            <CardContent>
              <Accordion :key="q ? 'q-' + q : 'all'" :multiple="!!q" :default-value="q ? g.items.map((i) => i.q) : undefined">
                <AccordionItem v-for="i in g.items" :key="i.q" :value="i.q">
                  <AccordionHeader>
                    <AccordionTrigger>{{ i.q }}</AccordionTrigger>
                  </AccordionHeader>
                  <AccordionPanel>
                    <p class="text-[13px] leading-relaxed text-muted-foreground">{{ i.a }}</p>
                  </AccordionPanel>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </template>
        <template v-else>
          <Empty class="py-12">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CircleHelp v-bind="icon" />
              </EmptyMedia>
              <EmptyTitle>No answer for "{{ query }}"</EmptyTitle>
              <EmptyDescription>Ask us with the form; a person replies within a working day.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </template>
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <form
            novalidate
            class="flex flex-col gap-[inherit]"
            @submit.prevent="send"
          >
            <CardHeader>
              <CardTitle class="flex items-center gap-2">
                <LifeBuoy v-bind="icon" />
                Ask support
              </CardTitle>
              <CardDescription>A person replies within a working day, Monday to Friday.</CardDescription>
            </CardHeader>
            <CardContent class="flex flex-col gap-4">
              <LabelledField label="About">
                <Choice
                  label="About"
                  :value="topic"
                  @change="topic = $event"
                  :options="topics"
                />
              </LabelledField>
              <LabelledField label="Message" :error="error">
                <Textarea :rows="5" :value="message" placeholder="What happened, and what you expected" @value-change="setMessage" />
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
              <Keyboard v-bind="icon" class="text-muted-foreground" />
              Keyboard shortcuts
            </span>
            <Button size="sm" @click="setOpen('shortcuts', true)">Show</Button>
          </CardContent>
        </Card>
      </div>
    </div>
  </div>
</template>
