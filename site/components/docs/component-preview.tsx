"use client"

import { Code2, Eye, Monitor, Smartphone, Tablet, Terminal } from "lucide-react"
import * as React from "react"

import { AgentPreview } from "@/components/agent-preview"
import { Button } from "@/components/ui/button"
import { MotionStyleSwitcher } from "@/components/ui/preferences"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"
import { type ControlValues, defaultValues } from "@/lib/controls"
import { Customize } from "@/lib/customize"
import { cn } from "@/lib/utils"
import { Demo, DemoFrame, useDemoModule } from "@site/components/demo"
import { ExampleCopy, PreviewCode } from "@site/components/docs/preview-code"
import { ResponsivePreview, type PreviewViewport } from "@site/components/docs/responsive-preview"
import { previewCode, type PreviewSource } from "@site/lib/preview-code"
import { previewPreferencesKey, readPreviewPreferences, writePreviewPreferences } from "@site/lib/preview-preferences"

import "./playground.css"

const devices = [
  { value: "desktop", label: "Desktop", Icon: Monitor },
  { value: "tablet", label: "Tablet", Icon: Tablet },
  { value: "mobile", label: "Mobile", Icon: Smartphone },
] as const

export function ComponentPreview(props: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  return <ComponentPlayground key={props.slug} {...props} />
}

/** One configuration drives the mounted demo, the displayed source and the clipboard. */
function ComponentPlayground({ slug, source, children }: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  const [view, setView] = React.useState("preview")
  const [viewport, setViewport] = React.useState<PreviewViewport>("desktop")
  const demo = useDemoModule(slug)
  const [changed, setChanged] = React.useState<ControlValues>({})
  const [speed, setSpeed] = React.useState(1)
  const [restored, setRestored] = React.useState(false)
  /* `?agent=<slug>` (the landing's Agent view film links here) opens this preview with the inspector on. Read after
     hydration: the page HTML is cached without the query. */
  const [agentOnArrival, setAgentOnArrival] = React.useState(false)
  React.useEffect(() => {
    if (new URLSearchParams(window.location.search).get("agent") === slug) setAgentOnArrival(true)
  }, [slug])
  React.useLayoutEffect(() => {
    if (!demo) return
    try {
      const saved = readPreviewPreferences(localStorage.getItem(previewPreferencesKey(slug)), demo.controls)
      setChanged(saved.values)
      setSpeed(saved.speed)
    } catch { /* Storage may be unavailable; this visit still keeps its live settings. */ }
    setRestored(true)
  }, [demo, slug])
  React.useEffect(() => {
    if (!restored || !demo) return
    try {
      const key = previewPreferencesKey(slug)
      const saved = writePreviewPreferences(changed, demo.controls, speed)
      if (saved === null) localStorage.removeItem(key)
      else localStorage.setItem(key, saved)
    } catch { /* Keep customization usable when browser storage is disabled or full. */ }
  }, [changed, demo, restored, slug, speed])
  const values = React.useMemo(() => ({ ...defaultValues(demo?.controls), ...changed }), [demo, changed])
  const code = React.useMemo(() => source ? previewCode(source, values, speed) : null, [source, values, speed])
  const customized = speed !== 1 || Object.entries(demo?.controls ?? {}).some(([name, control]) => values[name] !== control.default)
  const hasCode = Boolean(source || children)

  return (
    <section id="preview" aria-label="Component playground" className="kf-playground not-prose my-5 min-w-0 scroll-mt-28">
      <div className="kf-play-tools">
        {hasCode ? (
          <SegmentedControl aria-label="Demo view" value={view} onValueChange={(value) => value && setView(value as string)}>
            <SegmentedControlItem value="preview"><Eye aria-hidden /> Preview</SegmentedControlItem>
            <SegmentedControlItem value="code"><Code2 aria-hidden /> Code</SegmentedControlItem>
          </SegmentedControl>
        ) : <span className="text-sm font-medium">Live preview</span>}
        <div className="kf-play-actions">
          <a href={source ? "#installation" : `/docs/components/${slug}#installation`} aria-label="Installation" title="Installation">
            <Terminal aria-hidden className="size-4" /><span>Install</span>
          </a>
          {code && <ExampleCopy code={code} promptFor={slug} />}
        </div>
      </div>
      <div className="kf-play-frame">
        <div role="group" aria-label="Screen size" className="kf-play-devices">
          {devices.map(({ value, label, Icon }) => (
            <Button key={value} variant="ghost" size="icon" aria-pressed={viewport === value} aria-label={label}
              title={value === "tablet" ? "Tablet · 768px" : value === "mobile" ? "Mobile · 375px" : "Desktop · full width"}
              onClick={() => { setViewport(value); setView("preview") }}>
              <Icon aria-hidden />
            </Button>
          ))}
        </div>
        <div className={cn(view !== "preview" && "hidden")}>
          <AgentPreview key={agentOnArrival ? "agent" : "plain"} label={slug} defaultEnabled={agentOnArrival}>
            <ResponsivePreview viewport={viewport} onViewportChange={setViewport}>
              <DemoFrame demo={demo} slug={slug} values={values} speed={speed === 1 ? undefined : speed} className="kf-play-stage min-h-[320px]" pad={24} />
            </ResponsivePreview>
          </AgentPreview>
        </div>
        {hasCode && view === "code" && (code
          ? <PreviewCode code={code} changed={customized} />
          : <div className="mt-12 max-h-[480px] overflow-auto [&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0">{children}</div>)}
      </div>
      <div id="customize" className="mt-6 scroll-mt-28">
        <Customize className="kf-play-adjust" controls={demo?.controls} values={values}
          onChange={(name, value) => setChanged((now) => ({ ...now, [name]: value }))}
          speed={speed} onSpeedChange={setSpeed} onReset={() => { setChanged({}); setSpeed(1) }} />
      </div>
    </section>
  )
}

/* Two demos under one switcher, for the motion styles page. */
export function MotionStylePlayground({ slugs = ["switch", "segmented-control"] }: { slugs?: string[] }) {
  return (
    <div className="kf-play-pair not-prose my-6 min-w-0">
      <div className="flex flex-wrap items-center gap-3 pb-3">
        <span className="text-[13px] font-medium">Motion style</span>
        <MotionStyleSwitcher />
        <span className="text-[12.5px] text-muted-foreground">Saved across the site.</span>
      </div>
      <div className="kf-play-duo grid">
        {slugs.map((slug) => (
          <Demo key={slug} slug={slug} className="kf-play-stage min-h-[300px]" pad={24} />
        ))}
      </div>
    </div>
  )
}
