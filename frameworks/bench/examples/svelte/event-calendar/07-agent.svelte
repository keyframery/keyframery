<script lang="ts">
// Agent
// An AI agent finds a visit through UI SDK's bridge, opens it and moves it. Removing it needs the person to confirm.
  import { onMount } from "svelte"
  import { createAgent } from "@ui-sdk/svelte/agent"
  import { Button } from "$lib/components/keyframery/button"
  import { EventCalendar, type CalendarChange, type CalendarEvent } from "$lib/components/keyframery/event-calendar"
  import { Switch } from "$lib/components/keyframery/switch"
  import { cn } from "$lib/utils"
  import { clinicOptions, followUpId } from "./fixtures"

  const label = "Clinic schedule for agent"
  const jobs = [
    { label: "Open Dr. Rao’s visit", action: "selectEvent", args: [followUpId], result: "Opened Dr. Rao’s visit." },
    { label: "Move visit to Friday", action: "moveEvent", args: [followUpId, "2026-12-04T15:00:00-05:00"], result: "Moved the visit to Friday at 3 PM." },
    { label: "Request removal", action: "removeEvent", args: [followUpId], result: "Review the removal before confirming." },
  ]
  let status = $state("")
  let running = $state(false)
  let enabled = $state(false)
  let snapshot = $state("")
  const inspector = $props.id()
  let agent: ReturnType<typeof createAgent> | undefined

  function scheduleFields(event: CalendarEvent) {
    const { id, title, allDay, start, end, calendarId, categoryId, occurrence } = event
    return { id, title, allDay, start, end, calendarId, categoryId, occurrence }
  }

  const changes: {
    reason: string
    source: string
    mutation: { id: string; kind: CalendarChange["mutation"]["kind"]; before?: ReturnType<typeof scheduleFields>; after?: ReturnType<typeof scheduleFields> }
  }[] = []
  const proof = { createAgent, changes }
  let proofEnabled = false
  onMount(() => {
    const host = window as Window & { __kfCalendarProof?: typeof proof }
    if (new URLSearchParams(location.search).get("proof") !== "1") return
    proofEnabled = true
    host.__kfCalendarProof = proof
    return () => { if (host.__kfCalendarProof === proof) delete host.__kfCalendarProof }
  })

  function logChange(_events: readonly CalendarEvent[], { reason, source, mutation }: CalendarChange) {
    if (!proofEnabled) return
    const { id, kind } = mutation
    const before = "before" in mutation ? scheduleFields(mutation.before) : undefined
    const after = "after" in mutation ? scheduleFields(mutation.after) : undefined
    changes.push({ reason, source, mutation: { id, kind, before, after } })
  }

  function showSnapshot(next: boolean) {
    enabled = next
    if (!next) return
    agent ??= createAgent()
    snapshot = JSON.stringify(agent.snapshot(), null, 2)
  }

  async function run(job: typeof jobs[number]) {
    running = true
    try {
      agent ??= createAgent()
      const target = agent.snapshot().find((entry) => entry.component === "event-calendar" && entry.label === label)
      if (!target) {
        status = "The calendar is unavailable."
        return
      }
      const matches = await agent.query({ within: target.ref, text: "Dr. Rao" })
      if (!Array.isArray(matches) || !matches.some((match) => match.items?.some((item) => item.value === followUpId))) {
        status = "Dr. Rao’s visit is outside the visible dates or calendar filters."
        return
      }
      const result = await agent.act({ steps: [{ ref: target.ref, action: job.action, args: job.args }] })
      status = result.ok ? job.result : result.error?.message ?? "The action was declined."
      if (enabled) showSnapshot(true)
    } catch {
      status = "The action could not be completed."
    } finally {
      running = false
    }
  }
</script>

<div data-agent-preview-layout class="@container/agent-preview min-w-0 w-full">
  <div data-agent-hidden class="flex min-h-12 items-center justify-between gap-3 border-b border-border px-4 py-2">
    <p class="min-w-0 truncate text-[12px] text-muted-foreground">
      <span class="@[560px]/agent-preview:hidden">{enabled ? "Tap a name to find it." : "See it as an AI agent does."}</span>
      <span class="hidden @[560px]/agent-preview:inline">{enabled ? "Hover a part to find it in the preview." : "See this component the way an AI agent does."}</span>
    </p>
    <label class="relative inline-flex shrink-0 cursor-pointer items-center gap-2.5 rounded-[9px] border border-foreground/30 bg-muted/70 px-2 py-1 text-[12px] font-medium text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--background)_75%,transparent),0_1px_2px_color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:border-foreground/45 hover:bg-muted before:pointer-events-none before:absolute before:-top-px before:-start-px before:size-[8px] before:rounded-ss-[9px] before:border-s before:border-t before:border-foreground/65 after:pointer-events-none after:absolute after:-end-px after:-bottom-px after:size-[8px] after:rounded-ee-[9px] after:border-e after:border-b after:border-foreground/65">
      Agent view
      <Switch aria-label="Agent view for clinic schedule" aria-controls={enabled ? inspector : undefined}
        checked={enabled} onCheckedChange={showSnapshot} class="[--switch-width:32px] [--switch-height:20px] [--switch-thumb-size:16px]" />
    </label>
  </div>
  <div class={cn("grid min-w-0 items-stretch", enabled && "@[720px]/agent-preview:grid-cols-[minmax(0,1fr)_320px]")}>
    <div data-agent-preview-canvas class="min-w-0">
      <div data-agent-hidden class="mb-3 flex flex-wrap items-center gap-2">
        {#each jobs as job (job.action)}<Button type="button" variant="outline" disabled={running} onclick={() => { void run(job) }}>{job.label}</Button>{/each}
        {#if status}<p role="status" class="basis-full text-sm text-muted-foreground">{status}</p>{/if}
      </div>
      <EventCalendar {...clinicOptions} {label} onEventsChange={logChange} />
    </div>
    {#if enabled}
      <aside id={inspector} aria-label="Agent view of clinic schedule" data-agent-hidden class="overflow-auto border-s p-3">
        <button type="button" class="mb-2 text-xs underline" onclick={() => showSnapshot(true)}>Refresh snapshot</button>
        <pre class="max-h-96 overflow-auto text-xs">{snapshot}</pre>
      </aside>
    {/if}
  </div>
</div>
