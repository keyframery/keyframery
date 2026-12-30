"use client"

import * as React from "react"

import { MotionStyleSwitcher } from "@/components/ui/preferences"
import { Customize } from "@/lib/customize"
import { Demo, DemoFrame, useDemoModule } from "@site/components/demo"
import { ExampleCopy, PreviewCode } from "@site/components/docs/preview-code"
import { uiFrameworks } from "@site/lib/ui-frameworks"
import { previewCode, webPreviewCode, type PreviewSource } from "@site/lib/preview-code"

import { useGroup } from "./install-block"
import { Playground } from "./playground"
import { usePlaygroundSettings } from "./use-playground-settings"

const frameworks = uiFrameworks.filter(f => f.supported).map(f => f.name)

export function ComponentPreview(props: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  return <ComponentPlayground key={props.slug} {...props} />
}

/** One configuration drives the mounted demo, the displayed source and the clipboard. */
function ComponentPlayground({ slug, source, children }: { slug: string; source?: PreviewSource; children?: React.ReactNode }) {
  const demo = useDemoModule(slug)
  const { values, setChanged, speed, setSpeed, customized } = usePlaygroundSettings(slug, demo?.controls, Boolean(demo))
  const [framework, , relay] = useGroup("framework", frameworks, "React")
  const web = framework === "Web Components"
  const code = React.useMemo(() => {
    if (!source) return null
    if (!web) return previewCode(source, values, speed)
    const changed = Object.fromEntries(Object.entries(values).filter(([key, value]) => value !== demo?.controls?.[key]?.default))
    return webPreviewCode(slug, changed, speed)
  }, [source, web, values, speed, demo, slug])
  const hasCode = Boolean(source || children)

  return (
    <>
      {relay}
      <Playground
        slug={slug}
        installHref={source ? "#installation" : `/docs/components/${slug}#installation`}
        action={code && <ExampleCopy code={code} promptFor={slug} web={web} />}
        code={hasCode && (code
          ? <PreviewCode code={code} changed={customized} lang={web ? "html" : "tsx"} />
          : <div className="mt-12 max-h-[480px] overflow-auto [&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0">{children}</div>)}
        customize={
          <Customize className="kf-play-adjust" controls={demo?.controls} values={values}
            onChange={(name, value) => setChanged((now) => ({ ...now, [name]: value }))}
            speed={speed} onSpeedChange={setSpeed} onReset={() => { setChanged({}); setSpeed(1) }} />
        }
      >
        <DemoFrame demo={demo} slug={slug} values={values} speed={speed === 1 ? undefined : speed} className="kf-play-stage min-h-[320px]" pad={24} />
      </Playground>
    </>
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
