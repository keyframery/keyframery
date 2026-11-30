<script setup lang="ts">
import { createAgent, type AgentStep } from "@ui-sdk/vue/agent"
import { elementOf } from "@ui-sdk/vue/observe"
import { ref } from "vue"

import { AgentPointer, createAgentPointer } from "@/components/keyframery/agent-pointer"
import { createApprovals } from "@/components/keyframery/approval"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Form, FormItem, FormLabel, FormMessage, FormStatus, FormSubmit } from "@/components/keyframery/form"
import { Input } from "@/components/keyframery/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/keyframery/select"

const times = { "sat-11": "Saturday, 11:00", "sat-14": "Saturday, 14:00" }
const planned: AgentStep[] = [
  { ref: "Full name", action: "setValue", args: ["Maya Okafor"] },
  { ref: "Phone", action: "setValue", args: ["07700 900461"] },
  { ref: "Email", action: "setValue", args: ["maya@okafor.studio"] },
  { ref: "Viewing time", action: "setValue", args: ["sat-11"] },
  { ref: "Book a viewing", action: "submit" },
  { ref: "Manage booking", action: "press" },
  { ref: "Cancel booking", action: "press" },
]

const scope = ref<HTMLDivElement>()
const dialog = ref<HTMLDialogElement>()
const booked = ref(false)
const cancelled = ref(false)
const running = ref(false)
const started = ref(false)
const formKey = ref(0)
const approvals = createApprovals({
  keep: 0,
  describe: () => ({
    title: "Cancel the previous viewing?",
    description: "Maya’s Tuesday slot will be released. Her Saturday booking stays confirmed.",
    target: "",
  }),
})
const pointer = createAgentPointer({
  resolveTarget: (step) => step.action === "submit" ? scope.value?.querySelector('[data-slot="form-submit"]') ?? undefined : undefined,
  previewValue: ({ args: [value] }) => typeof value === "string" ? times[value as keyof typeof times] ?? value : undefined,
})
const bridge = createAgent({ allow: pointer.wrapAllow({
  approvals,
  authorize: (step) => !!scope.value?.contains(elementOf(step.ref)) &&
    planned.some((item) => item.ref === step.label && item.action === step.action),
}) })

async function run() {
  if (running.value || started.value) return
  started.value = true
  running.value = true
  try {
    const entries = bridge.snapshot()
    const steps = planned.map((step) => {
      const entry = entries.find((item) => item.label === step.ref && scope.value?.contains(elementOf(item.ref)))
      return entry ? { ...step, ref: entry.ref } : step
    })
    const result = await pointer.run(bridge, { steps })
    if (!result.ok) dialog.value?.close()
  } finally {
    running.value = false
  }
}

function book() {
  booked.value = true
  return { message: "Saturday viewing confirmed." }
}

function cancelBooking() {
  cancelled.value = true
  dialog.value?.close()
}

function keepBooking() {
  pointer.takeOver()
  dialog.value?.close()
}

function reset() {
  dialog.value?.close()
  pointer.reset()
  started.value = false
  booked.value = false
  cancelled.value = false
  formKey.value++
}
</script>

<template>
  <div ref="scope" class="@container w-full max-w-[680px]" data-agent-pointer-demo data-agent-pointer-scope>
    <div class="rounded-[18px] border border-border bg-card text-card-foreground">
      <div class="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-4 py-3">
        <div class="space-y-0.5">
          <div class="text-[13px] font-semibold">Viewing desk</div>
          <div class="text-[11px] text-muted-foreground">Scripted run through UI SDK</div>
        </div>
        <div class="flex flex-wrap items-center gap-1.5" data-agent-hidden>
          <Button size="sm" data-pointer-play="start" :disabled="started" @click="run">Let the agent do it</Button>
          <Button variant="ghost" size="sm" data-pointer-play="reset" :disabled="running" @click="reset">Reset</Button>
        </div>
      </div>
      <div class="grid gap-4 p-4 @min-[36rem]:grid-cols-[1fr_190px]">
        <section class="min-w-0 rounded-[13px] bg-background p-3.5 ring-1 ring-border">
          <div class="flex items-center gap-3">
            <img src="/demo/canal.jpg" alt="" class="size-11 shrink-0 rounded-[8px] bg-muted object-cover" />
            <div class="min-w-0">
              <div class="text-[14px] font-semibold tracking-tight">Book a viewing</div>
              <div class="text-[12px] leading-snug text-muted-foreground">Two-bed flat on the canal, Hackney Wick</div>
            </div>
          </div>
          <Form :key="formKey" aria-label="Book a viewing" :submit="book" class="mt-3.5 [--form-gap:10px]">
            <div class="grid grid-cols-2 gap-2.5 @max-[23rem]:grid-cols-1">
              <FormItem name="name">
                <FormLabel>Full name</FormLabel>
                <Input autoComplete="name" required />
                <FormMessage match="valueMissing">Tell us who's coming.</FormMessage>
              </FormItem>
              <FormItem name="phone">
                <FormLabel>Phone</FormLabel>
                <Input type="tel" autoComplete="tel" required />
                <FormMessage match="valueMissing">Enter a phone number.</FormMessage>
              </FormItem>
            </div>
            <FormItem name="email">
              <FormLabel>Email</FormLabel>
              <Input type="email" autoComplete="email" required />
              <FormMessage match="typeMismatch">Enter a valid email address.</FormMessage>
            </FormItem>
            <div class="flex flex-wrap items-center gap-2.5 pt-1">
              <Select name="slot" required>
                <SelectTrigger aria-label="Viewing time" class="w-[150px]">
                  <SelectValue placeholder="Choose a time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="(text, value) of times" :key="value" :value="value">{{ text }}</SelectItem>
                </SelectContent>
              </Select>
              <FormSubmit successLabel="Booked">Book viewing</FormSubmit>
            </div>
            <FormStatus />
          </Form>
        </section>
        <section class="flex min-w-0 flex-col items-start gap-2.5 rounded-[13px] bg-muted/60 p-3.5">
          <div class="text-[12px] font-semibold">Previous booking</div>
          <div>
            <div class="text-[13px] font-medium">Tuesday, 16:00</div>
            <div class="text-[12px] text-muted-foreground">Hackney Wick · Maya Okafor</div>
          </div>
          <Badge :variant="cancelled ? 'secondary' : 'outline'">{{ cancelled ? 'Cancelled' : 'Confirmed' }}</Badge>
          <Button size="sm" variant="default" aria-label="Manage booking" :disabled="cancelled" @click="dialog?.showModal()">Manage booking</Button>
        </section>
      </div>
      <div class="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-1.5">
        <AgentPointer :controller="pointer" label="Claude" />
        <span class="text-[11px] text-muted-foreground">{{ booked ? 'New viewing booked' : 'Booking #1048' }}</span>
      </div>
    </div>
    <dialog ref="dialog" aria-label="Manage previous booking" @cancel="pointer.takeOver()" class="m-auto w-[min(360px,calc(100%-32px))] rounded-[16px] border border-border bg-popover p-4 text-popover-foreground shadow-xl backdrop:bg-foreground/25 dark:backdrop:bg-background/65">
      <div class="text-[15px] font-semibold">Previous viewing</div>
      <p class="mt-1 text-[13px] text-muted-foreground">Tuesday, 16:00 · Hackney Wick</p>
      <div class="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="destructive" autofocus data-agent-confirm="Release Tuesday’s viewing slot" @click="cancelBooking">Cancel booking</Button>
        <Button size="sm" variant="default" data-agent-hidden @click="keepBooking">Keep booking</Button>
      </div>
    </dialog>
  </div>
</template>
