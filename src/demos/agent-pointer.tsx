import { createAgent, type AgentStep } from "@ui-sdk/react/agent"
import { elementOf } from "@ui-sdk/react/observe"
import * as React from "react"

import { AgentPointer, createAgentPointer } from "@/components/ui/agent-pointer"
import { createApprovals } from "@/components/ui/approval"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Form, FormItem, FormLabel, FormMessage, FormStatus, FormSubmit } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export const meta = { name: "Agent Pointer", group: "AI" }

export const play = [{ click: '[data-pointer-play="start"]', wait: 5600 }]

export const controls = {
  label: { type: "text", label: "Agent label", default: "Claude" },
  showValues: { type: "switch", label: "Preview values", default: true },
  themeSize: { type: "slider", label: "Cursor size", min: 16, max: 40, step: 1, default: 25, unit: "px", group: "Layout" },
  themeRadius: { type: "slider", label: "Label corners", min: 0, max: 14, step: 1, default: 6, unit: "px", group: "Layout" },
  themeFont: { type: "slider", label: "Label text", min: 10, max: 16, step: 1, default: 12, unit: "px", group: "Layout" },
  themeRing: { type: "slider", label: "Target outline", min: 1, max: 5, step: 1, default: 2, unit: "px", group: "Layout" },
  themeAccent: { type: "color", label: "Cursor and target", default: "", group: "Colours" },
  themeInk: { type: "color", label: "Agent label text", default: "", group: "Colours" },
  themePreview: { type: "color", label: "Preview surface", default: "", group: "Colours" },
  themePreviewInk: { type: "color", label: "Preview text", default: "", group: "Colours" },
} as const

const times = { "sat-11": "Saturday, 11:00", "sat-14": "Saturday, 14:00" }
const bookingSteps: AgentStep[] = [
  { ref: "Full name", action: "setValue", args: ["Maya Okafor"] },
  { ref: "Phone", action: "setValue", args: ["07700 900461"] },
  { ref: "Email", action: "setValue", args: ["maya@okafor.studio"] },
  { ref: "Viewing time", action: "setValue", args: ["sat-11"] },
  { ref: "Book a viewing", action: "submit" },
]

const planned: AgentStep[] = [
  ...bookingSteps,
  { ref: "Manage booking", action: "press" },
  { ref: "Cancel booking", action: "press" },
]

type DemoProps = {
  label?: string
  showValues?: boolean
  themeSize?: number
  themeRadius?: number
  themeFont?: number
  themeRing?: number
  themeAccent?: string
  themeInk?: string
  themePreview?: string
  themePreviewInk?: string
}

export default function AgentPointerDemo({
  label = "Claude", showValues = true, themeSize = 25, themeRadius = 6, themeFont = 12, themeRing = 2,
  themeAccent = "", themeInk = "", themePreview = "", themePreviewInk = "",
}: DemoProps) {
  const scope = React.useRef<HTMLDivElement>(null)
  const dialog = React.useRef<HTMLDialogElement>(null)
  const preview = React.useRef(showValues)
  preview.current = showValues
  const [booked, setBooked] = React.useState(false)
  const [cancelled, setCancelled] = React.useState(false)
  const [running, setRunning] = React.useState(false)
  const [started, setStarted] = React.useState(false)
  const [edited, setEdited] = React.useState(false)
  const [formKey, setFormKey] = React.useState(0)
  const [{ pointer, bridge }] = React.useState(() => {
    const approvals = createApprovals({
      keep: 0,
      describe: () => ({
        title: "Cancel the previous viewing?",
        description: "Maya’s Tuesday slot will be released. Her Saturday booking stays confirmed.",
        target: "",
      }),
    })
    const pointer = createAgentPointer({
      resolveTarget: (action) => action.action === "submit" ? scope.current?.querySelector('[data-slot="form-submit"]') ?? undefined : undefined,
      previewValue: ({ args: [value] }) => preview.current && typeof value === "string" ? times[value as keyof typeof times] ?? value : undefined,
    })
    const bridge = typeof window === "undefined" ? undefined : createAgent({
      allow: pointer.wrapAllow({ approvals, authorize: (step) =>
        !!scope.current?.contains(elementOf(step.ref)) &&
        planned.some((item) => item.ref === step.label && item.action === step.action) }),
    })
    return { pointer, bridge }
  })

  async function run() {
    if (running || started || !bridge) return
    setStarted(true)
    setRunning(true)
    try {
      const entries = bridge.snapshot()
      // Autoplay previews the booking. Opening a modal requires the visitor to start the run.
      const autoplaying = scope.current?.closest('[data-playback="playing"]')
      const steps = (autoplaying ? bookingSteps : planned).map((step) => {
        const entry = entries.find((item) => item.label === step.ref && scope.current?.contains(elementOf(item.ref)))
        return entry ? { ...step, ref: entry.ref } : step
      })
      const result = await pointer.run(bridge, { steps })
      if (!result.ok) dialog.current?.close()
    } finally {
      setRunning(false)
    }
  }

  function reset() {
    dialog.current?.close()
    pointer.reset()
    setStarted(false)
    setBooked(false)
    setCancelled(false)
    setEdited(false)
    setFormKey((key) => key + 1)
  }

  const theme = {
    "--agent-pointer-accent": themeAccent || undefined,
    "--agent-pointer-ink": themeInk || undefined,
    "--agent-pointer-preview": themePreview || undefined,
    "--agent-pointer-preview-ink": themePreviewInk || undefined,
    "--agent-pointer-size": `${themeSize}px`,
    "--agent-pointer-radius": `${themeRadius}px`,
    "--agent-pointer-font": `${themeFont}px`,
    "--agent-pointer-ring": `${themeRing}px`,
  } as React.CSSProperties

  return (
    <div ref={scope} className="@container w-full max-w-[680px]" data-agent-pointer-demo data-agent-pointer-scope data-preview-values={showValues}>
      <div className="rounded-[18px] border border-border bg-card text-card-foreground">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-border px-4 py-3">
          <div className="space-y-0.5">
            <div className="text-[13px] font-semibold">Viewing desk</div>
            <div className="text-[11px] text-muted-foreground">Scripted run through UI SDK</div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5" data-agent-hidden>
            <Button size="sm" data-pointer-play="start" disabled={started} onClick={run}>Let the agent do it</Button>
            <Button variant="ghost" size="sm" disabled={running || !(started || edited || booked || cancelled)} onClick={reset}>Reset</Button>
          </div>
        </div>
        <div className="grid gap-4 p-4 @min-[36rem]:grid-cols-[1fr_190px]">
          <section className="min-w-0 rounded-[13px] bg-background p-3.5 ring-1 ring-border">
            <div className="flex items-center gap-3">
              <img src="/demo/canal.jpg" alt="" className="size-11 shrink-0 rounded-[8px] bg-muted object-cover" />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold tracking-tight">Book a viewing</div>
                <div className="text-[12px] leading-snug text-muted-foreground">Two-bed flat on the canal, Hackney Wick</div>
              </div>
            </div>
            <Form key={formKey} aria-label="Book a viewing" onInput={() => setEdited(true)} onInvalidCapture={() => setEdited(true)} submit={() => { setBooked(true); return { message: "Saturday viewing confirmed." } }} className="mt-3.5 [--form-gap:10px]">
              <div className="grid grid-cols-2 gap-2.5 @max-[23rem]:grid-cols-1">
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
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <Select name="slot" required onValueChange={() => setEdited(true)}>
                  <SelectTrigger aria-label="Viewing time" className="w-[150px]">
                    <SelectValue placeholder="Choose a time" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(times).map(([value, text]) => <SelectItem key={value} value={value}>{text}</SelectItem>)}
                  </SelectContent>
                </Select>
                <FormSubmit successLabel="Booked">Book viewing</FormSubmit>
              </div>
              <FormStatus />
            </Form>
          </section>
          <section className="flex min-w-0 flex-col items-start gap-2.5 rounded-[13px] bg-muted/60 p-3.5">
            <div className="text-[12px] font-semibold">Previous booking</div>
            <div>
              <div className="text-[13px] font-medium">Tuesday, 16:00</div>
              <div className="text-[12px] text-muted-foreground">Hackney Wick · Maya Okafor</div>
            </div>
            <Badge variant={cancelled ? "secondary" : "outline"}>{cancelled ? "Cancelled" : "Confirmed"}</Badge>
            <Button size="sm" variant="default" aria-label="Manage booking" disabled={cancelled} onClick={() => dialog.current?.showModal()}>Manage booking</Button>
          </section>
        </div>
        <div className="flex min-h-12 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border px-4 py-1.5">
          <AgentPointer controller={pointer} label={label} style={theme} />
          <span className="text-[11px] text-muted-foreground">{booked ? "New viewing booked" : "Booking #1048"}</span>
        </div>
      </div>
      <dialog ref={dialog} aria-label="Manage previous booking" onCancel={() => pointer.takeOver()} className="m-auto w-[min(360px,calc(100%-32px))] rounded-[16px] border border-border bg-popover p-4 text-popover-foreground shadow-xl backdrop:bg-foreground/25 dark:backdrop:bg-background/65">
        <div className="text-[15px] font-semibold">Previous viewing</div>
        <p className="mt-1 text-[13px] text-muted-foreground">Tuesday, 16:00 · Hackney Wick</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button size="sm" variant="destructive" autoFocus data-agent-confirm="Release Tuesday’s viewing slot" onClick={() => { setCancelled(true); dialog.current?.close() }}>Cancel booking</Button>
          <Button size="sm" variant="default" data-agent-hidden onClick={() => { pointer.takeOver(); dialog.current?.close() }}>Keep booking</Button>
        </div>
      </dialog>
    </div>
  )
}
