"use client"

import * as React from "react"

import { MotionStyleSwitcher } from "@/components/ui/preferences"
import { type ControlValues, defaultValues } from "@/lib/controls"
import { Customize } from "@/lib/customize"
import { Demo, DemoFrame, useDemoModule } from "@site/components/demo"
import { ExampleCopy, PreviewCode } from "@site/components/docs/preview-code"
import { previewCode, type PreviewSource } from "@site/lib/preview-code"
import { previewPreferencesKey, readPreviewPreferences, writePreviewPreferences } from "@site/lib/preview-preferences"

import { Playground } from "./playground"

export function ComponentPreview(props: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  return <ComponentPlayground key={props.slug} {...props} />
}

/** One configuration drives the mounted demo, the displayed source and the clipboard. */
function ComponentPlayground({ slug, source, children }: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  const demo = useDemoModule(slug)
  const [changed, setChanged] = React.useState<ControlValues>({})
  const [speed, setSpeed] = React.useState(1)
  const [restored, setRestored] = React.useState(false)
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
    <Playground
      slug={slug}
      installHref={source ? "#installation" : `/docs/components/${slug}#installation`}
      action={code && <ExampleCopy code={code} promptFor={slug} />}
      code={hasCode && (code
        ? <PreviewCode code={code} changed={customized} />
        : <div className="mt-12 max-h-[480px] overflow-auto [&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0">{children}</div>)}
      customize={
        <Customize className="kf-play-adjust" controls={demo?.controls} values={values}
          onChange={(name, value) => setChanged((now) => ({ ...now, [name]: value }))}
          speed={speed} onSpeedChange={setSpeed} onReset={() => { setChanged({}); setSpeed(1) }} />
      }
    >
      <DemoFrame demo={demo} slug={slug} values={values} speed={speed === 1 ? undefined : speed} className="kf-play-stage min-h-[320px]" pad={24} />
    </Playground>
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
