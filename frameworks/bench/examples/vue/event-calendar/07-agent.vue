<script setup lang="ts">
// Agent
// An AI agent finds a visit through UI SDK's bridge, opens it and moves it. Removing it needs the person to confirm.
import { onBeforeUnmount, onMounted, ref, useId } from "vue"
import { createAgent } from "@ui-sdk/vue/agent"
import { Button } from "@/components/keyframery/button"
import { EventCalendar, type CalendarChange, type CalendarEvent, type Mutation } from "@/components/keyframery/event-calendar"
import { Switch } from "@/components/keyframery/switch"
import { cn } from "@/lib/utils"
import { clinicOptions, followUpId } from "./fixtures"

const label = "Clinic schedule for agent"
const jobs = [
  { label: "Open Dr. Rao’s visit", action: "selectEvent", args: [followUpId], result: "Opened Dr. Rao’s visit." },
  { label: "Move visit to Friday", action: "moveEvent", args: [followUpId, "2026-12-04T15:00:00-05:00"], result: "Moved the visit to Friday at 3 PM." },
  { label: "Request removal", action: "removeEvent", args: [followUpId], result: "Review the removal before confirming." },
]
const status = ref("")
const running = ref(false)
const enabled = ref(false)
const inspector = useId()
const snapshot = ref("")
let agent: ReturnType<typeof createAgent> | undefined
const changes: { reason: string; source: string; mutation: Mutation }[] = []
const proof = { createAgent, changes }
onMounted(() => {
  if (new URLSearchParams(location.search).has("proof")) Object.assign(window, { __kfCalendarProof: proof })
})
onBeforeUnmount(() => {
  if (Object.getOwnPropertyDescriptor(window, "__kfCalendarProof")?.value === proof) Reflect.deleteProperty(window, "__kfCalendarProof")
})
function logChange(_events: readonly CalendarEvent[], details: CalendarChange) {
  changes.push({ reason: details.reason, source: details.source, mutation: details.mutation })
}
function showSnapshot(next: boolean) {
  enabled.value = next
  if (!next) return
  agent ??= createAgent()
  snapshot.value = JSON.stringify(agent.snapshot(), null, 2)
}
async function run(job: typeof jobs[number]) {
  running.value = true
  try {
    agent ??= createAgent()
    const target = agent.snapshot().find((entry) => entry.component === "event-calendar" && entry.label === label)
    if (!target) {
      status.value = "The calendar is unavailable."
      return
    }
    const matches = agent.query({ within: target.ref, text: "Dr. Rao" })
    if (!JSON.stringify(matches).includes(followUpId)) {
      status.value = "Dr. Rao’s visit is outside the visible dates or calendar filters."
      return
    }
    const result = await agent.act({ steps: [{ ref: target.ref, action: job.action, args: job.args }] })
    status.value = result.ok ? job.result : result.error?.message ?? "The action was declined."
    if (enabled.value) showSnapshot(true)
  } finally {
    running.value = false
  }
}
</script>

<template>
  <div data-agent-preview-layout class="@container/agent-preview min-w-0 w-full">
    <div data-agent-hidden class="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-2">
      <p class="min-w-0 truncate text-[12px] text-muted-foreground">
        <span class="@[560px]/agent-preview:hidden">{{ enabled ? 'Inspect the calendar snapshot.' : 'See it as an AI agent does.' }}</span>
        <span class="hidden @[560px]/agent-preview:inline">{{ enabled ? 'Inspect the calendar snapshot.' : 'See this component the way an AI agent does.' }}</span>
      </p>
      <label class="relative inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-[9px] border border-foreground/30 bg-muted/70 px-2 py-1 text-[12px] font-medium text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--background)_75%,transparent),0_1px_2px_color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:border-foreground/45 hover:bg-muted before:pointer-events-none before:absolute before:-top-px before:-start-px before:size-[8px] before:rounded-ss-[9px] before:border-s before:border-t before:border-foreground/65 after:pointer-events-none after:absolute after:-end-px after:-bottom-px after:size-[8px] after:rounded-ee-[9px] after:border-e after:border-b after:border-foreground/65">
        Agent view
        <Switch aria-label="Agent view for clinic schedule" :aria-controls="enabled ? inspector : undefined"
          :checked="enabled" @checked-change="showSnapshot" class="[--switch-width:32px] [--switch-height:20px] [--switch-thumb-size:16px]" />
      </label>
    </div>
    <div :class="cn('grid min-w-0 items-stretch', enabled && '@[720px]/agent-preview:grid-cols-[minmax(0,1fr)_320px]')">
      <div data-agent-preview-canvas class="min-w-0">
        <div data-agent-hidden class="mb-3 flex flex-wrap items-center gap-2">
          <Button v-for="job in jobs" :key="job.action" type="button" :disabled="running" @click="run(job)">{{ job.label }}</Button>
          <p v-if="status" role="status" class="basis-full text-sm text-muted-foreground">{{ status }}</p>
        </div>
        <EventCalendar v-bind="clinicOptions" :label="label" @events-change="logChange" />
      </div>
      <aside v-if="enabled" :id="inspector" aria-label="Agent view of clinic schedule" data-agent-hidden class="overflow-auto border-s p-3">
        <button type="button" class="mb-2 text-xs underline" @click="showSnapshot(true)">Refresh snapshot</button>
        <pre class="max-h-96 overflow-auto text-xs">{{ snapshot }}</pre>
      </aside>
    </div>
  </div>
</template>
