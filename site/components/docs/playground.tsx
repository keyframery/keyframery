"use client"

import { Code2, Eye, Monitor, RotateCw, Smartphone, Tablet, Terminal } from "lucide-react"
import * as React from "react"
import { AgentPreview } from "@/components/agent-preview"
import { Button } from "@/components/ui/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { cn } from "@/lib/utils"
import { ResponsivePreview, type PreviewViewport } from "./responsive-preview"
import "./playground.css"

const devices = [
  { value: "desktop", label: "Desktop", Icon: Monitor },
  { value: "tablet", label: "Tablet", Icon: Tablet },
  { value: "mobile", label: "Mobile", Icon: Smartphone },
] as const

/** Keep the same mounted surface while switching devices or reading the source. */
export function Playground({ slug, installHref, action, code, afterPreview, customize, onReplay, children }: {
  slug: string
  installHref: string
  action?: React.ReactNode
  code?: React.ReactNode
  afterPreview?: React.ReactNode
  customize: React.ReactNode
  onReplay?: () => void
  children: React.ReactNode
}) {
  const [view, setView] = React.useState("preview")
  const [viewport, setViewport] = React.useState<PreviewViewport>("desktop")
  /* `?agent=<slug>` (the landing's Agent view film links here) opens this preview with the inspector on. Read after
     hydration: the page HTML is cached without the query. */
  const [agentOnArrival, setAgentOnArrival] = React.useState(false)
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("agent") === slug) setAgentOnArrival(true)
  }, [slug])

  return (
    <section id="preview" aria-label="Component playground" className="kf-playground not-prose my-5 min-w-0 scroll-mt-28">
      <div className="kf-play-tools">
        {code ? (
          <SegmentedControl aria-label="Demo view" value={view} onValueChange={(value) => value && setView(value as string)}>
            <SegmentedControlItem value="preview"><Eye aria-hidden /> Preview</SegmentedControlItem>
            <SegmentedControlItem value="code"><Code2 aria-hidden /> Code</SegmentedControlItem>
          </SegmentedControl>
        ) : <span className="text-sm font-medium">Live preview</span>}
        <div className="kf-play-actions">
          <a href={installHref} aria-label="Installation" title="Installation">
            <Terminal aria-hidden className="size-4" /><span>Install</span>
          </a>
          {action}
        </div>
      </div>
      <div className="kf-play-frame">
        <div role="group" aria-label={onReplay ? "Preview controls" : "Screen size"} className="kf-play-devices">
          {devices.map(({ value, label, Icon }) => (
            <Button key={value} variant="ghost" size="icon" aria-pressed={viewport === value} aria-label={label}
              title={value === "tablet" ? "Tablet · 768px" : value === "mobile" ? "Mobile · 375px" : "Desktop · full width"}
              onClick={() => { setViewport(value); setView("preview") }}>
              <Icon aria-hidden />
            </Button>
          ))}
          {onReplay && view === "preview" && (
            <Button variant="ghost" size="icon" aria-label="Replay the demo" title="Replay animation" onClick={onReplay}>
              <RotateCw aria-hidden />
            </Button>
          )}
        </div>
        <div className={cn(view !== "preview" && "hidden")}>
          <AgentPreview key={agentOnArrival ? "agent" : "plain"} label={slug} defaultEnabled={agentOnArrival}>
            <ResponsivePreview viewport={viewport} onViewportChange={setViewport}>
              {children}
            </ResponsivePreview>
          </AgentPreview>
        </div>
        {view === "code" && code}
      </div>
      {afterPreview}
      <div id="customize" className="mt-6 scroll-mt-28">
        {customize}
      </div>
    </section>
  )
}
