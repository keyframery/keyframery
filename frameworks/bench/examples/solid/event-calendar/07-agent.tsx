import { createSignal } from "solid-js"
import { createAgent } from "@ui-sdk/solid/agent"
import { Button } from "@/components/keyframery/button"
import { EventCalendar } from "@/components/keyframery/event-calendar"

const clinicDate = "2026-12-03"
const followUpId = "visit-rao-1203"
const clinicEvents = [
  { id: followUpId, title: "Dr. Rao follow-up", allDay: false, start: "2026-12-03T20:00:00Z", end: "2026-12-03T21:00:00Z" },
  { id: "review", title: "Review clinic", allDay: false, start: "2026-12-04T14:00:00Z", end: "2026-12-04T15:30:00Z" },
] as const
const clinicOptions = {
  label: "Clinic schedule", defaultDate: clinicDate, defaultView: "week",
  timeZone: "America/New_York", initialScrollTime: "09:00", defaultEvents: clinicEvents,
} as const

const label = "Clinic schedule for agent"
const jobs = [
  { label: "Open Dr. Rao’s visit", action: "selectEvent", args: [followUpId], result: "Opened Dr. Rao’s visit." },
  { label: "Move visit to Friday", action: "moveEvent", args: [followUpId, "2026-12-04T15:00:00-05:00"], result: "Moved the visit to Friday at 3 PM." },
  { label: "Request removal", action: "removeEvent", args: [followUpId], result: "Review the removal before confirming." },
]

export default function AgentCalendar() {
  const [status, setStatus] = createSignal("")
  const [running, setRunning] = createSignal(false)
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
  return <div class="w-full">
    <div data-agent-hidden class="mb-3 flex flex-wrap items-center gap-2">
      {jobs.map((job) => <Button type="button" disabled={running()} onClick={() => { void run(job) }}>{job.label}</Button>)}
      {status() && <p role="status" class="basis-full text-sm text-muted-foreground">{status()}</p>}
    </div>
    <EventCalendar {...clinicOptions} label={label} />
  </div>
}
