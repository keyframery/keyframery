// Agent
// An AI agent finds a visit through UI SDK's bridge, opens it and moves it. Removing it needs the person to confirm.
"use client"

import * as React from "react"
import { createAgent } from "@ui-sdk/react/agent"
import { AgentPreview } from "@/components/agent-preview"
import { Button } from "@/components/ui/button"
import { EventCalendar } from "@/components/ui/event-calendar"
import { clinicOptions, followUpId } from "./fixtures"
import { useCalendarProof } from "./use-proof"

const label = "Clinic schedule for agent"
const jobs = [
  { label: "Open Dr. Rao’s visit", action: "selectEvent", args: [followUpId], result: "Opened Dr. Rao’s visit." },
  { label: "Move visit to Friday", action: "moveEvent", args: [followUpId, "2026-12-04T15:00:00-05:00"], result: "Moved the visit to Friday at 3 PM." },
  { label: "Request removal", action: "removeEvent", args: [followUpId], result: "Review the removal before confirming." },
]

export default function AgentCalendar() {
  const changes = useCalendarProof()
  const [status, setStatus] = React.useState("")
  const [running, setRunning] = React.useState(false)
  async function run(job: typeof jobs[number]) {
    setRunning(true)
    try {
      const agent = createAgent()
      const target = agent.snapshot().find((entry) => entry.component === "event-calendar" && entry.label === label)
      if (!target) {
        setStatus("The calendar is unavailable.")
        return
      }
      const matches = await agent.query({ within: target.ref, text: "Dr. Rao" })
      if (!Array.isArray(matches) || !matches.some((match) => match.items?.some((item) => item.value === followUpId))) {
        setStatus("Dr. Rao’s visit is outside the visible dates or calendar filters.")
        return
      }
      const result = await agent.act({ steps: [{ ref: target.ref, action: job.action, args: job.args }] })
      setStatus(result.ok ? job.result : result.error?.message ?? "The action was declined.")
    } catch {
      setStatus("The action could not be completed.")
    } finally {
      setRunning(false)
    }
  }
  return <AgentPreview label="clinic schedule" className="w-full">
    <div data-agent-hidden className="mb-3 flex flex-wrap items-center gap-2">
      {jobs.map((job) => <Button key={job.action} type="button" disabled={running} onClick={() => { void run(job) }}>{job.label}</Button>)}
      {status && <p role="status" className="basis-full text-sm text-muted-foreground">{status}</p>}
    </div>
    <EventCalendar {...clinicOptions} label={label} onEventsChange={changes} />
  </AgentPreview>
}
