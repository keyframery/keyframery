"use client"

import { ArrowLeft, ArrowRight } from "lucide-react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react"

import { registerPreviewRuntime } from "@/lib/agent-preview"
import { Customize } from "@/lib/customize"
import { engines } from "@site/components/docs/install-block"
import { Playground } from "@site/components/docs/playground"
import { ExampleCopy, PreviewCode } from "@site/components/docs/preview-code"
import { usePlaygroundSettings } from "@site/components/docs/use-playground-settings"
import { interactionControls } from "@site/lib/interaction-controls"
import { interactionExample, interactionTarget } from "@site/lib/interaction-code"
import { interactions, interactionPath, numberOf } from "@site/lib/interactions"
import { SITE } from "@site/lib/shared"
import { frameworks, useInteractionOptions } from "./options"
import "./gallery.css"

const demos: Record<string, ComponentType> = {
  "orbit-copy": dynamic(() => import("@/interactions/orbit-copy")),
  "ribbon-gallery": dynamic(() => import("@/interactions/ribbon-gallery")),
  "rewind-send": dynamic(() => import("@/interactions/rewind-send")),
  "daylight-dial": dynamic(() => import("@/interactions/daylight-dial")),
  "prism-picker": dynamic(() => import("@/interactions/prism-picker")),
  "walk-filter": dynamic(() => import("@/interactions/walk-filter")),
  "gravity-bag": dynamic(() => import("@/interactions/gravity-bag")),
  "sound-field": dynamic(() => import("@/interactions/sound-field")),
  "elastic-feedback": dynamic(() => import("@/interactions/elastic-feedback")),
  "variable-wave": dynamic(() => import("@/interactions/variable-wave")),
  "shortcut-stage": dynamic(() => import("@/interactions/shortcut-stage")),
  "signal-square": dynamic(() => import("@/interactions/signal-square")),
}

const platform = {
  framework: { type: "select", label: "Framework", options: frameworks, default: "React" },
  engine: { type: "select", label: "Motion engine", options: engines, default: "CSS" },
} as const

export function NativeDemo({ slug, item, collection = "interactions" }: { slug: string; item: string; collection?: "blocks" | "interactions" }) {
  const host = useRef<HTMLDivElement>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    const node = host.current!
    let dispose: (() => void) | undefined
    let stopped = false
    const url = "/r/" + collection + "/runtime/" + item + ".js"
    import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url).then((module) => {
      if (stopped) return
      const unmount = module.mount(node)
      const unregister = collection === "blocks" ? registerPreviewRuntime(node, module) : undefined
      dispose = () => { unregister?.(); unmount() }
    }).catch(() => { if (!stopped) setError(true) })
    return () => {
      stopped = true
      dispose?.()
    }
  }, [item, collection])
  return (
    <>
      <link rel="stylesheet" href={"/r/" + collection + "/styles/" + slug + ".css"} precedence="interactions" />
      {error && <p className="ig-error" role="alert">This preview could not load. Replay the demo or choose another framework.</p>}
      <div ref={host} />
    </>
  )
}

export function InteractionPreview({ slug }: { slug: string }) {
  return <InteractionPlayground key={slug} slug={slug} />
}

function InteractionPlayground({ slug }: { slug: string }) {
  const { framework, setFramework, engine, setEngine, item, relay } = useInteractionOptions(slug)
  const [reset, setReset] = useState(0)
  const controls = interactionControls[slug]
  const { values, setChanged, speed, setSpeed, customized } = usePlaygroundSettings("interactions/" + slug, controls)
  const Demo = demos[slug]
  const index = interactions.findIndex((item) => item.slug === slug)
  const next = interactions[index + 1]
  const previous = interactions[index - 1]
  const { code, lang, attributes, style } = interactionExample(slug, framework, speed, controls, values)
  const target = interactionTarget(SITE, slug, framework)
  const prompt = [
    "Use Keyframery’s " + interactions[index].title + " interaction in my " + framework + " project with the " + engine + " engine.",
    "Read " + SITE + interactionPath(slug) + ".mdx for the installation steps, events and keyboard controls.",
    "If needed, install the interaction using " + (engine === "Motion" ? target.motion : target).command,
    "Adapt this example to the project and verify its keyboard and reduced motion behavior.", "", code,
  ].join("\n")

  return (
    <div className="ig-view not-prose">
      {relay}
      <Playground
        slug={slug}
        installHref="#installation"
        onReplay={() => setReset((run) => run + 1)}
        action={<ExampleCopy code={code} prompt={prompt} />}
        code={<PreviewCode code={code} lang={lang} changed={customized} />}
        customize={
          <Customize className="kf-play-adjust" controls={{ ...platform, ...controls }} values={{ framework, engine, ...values }}
            onChange={(key, value) => {
              if (key === "framework") setFramework(String(value))
              else if (key === "engine") setEngine(value === "Motion" ? "Motion" : "CSS")
              else setChanged(current => ({ ...current, [key]: value }))
            }}
            speed={speed} onSpeedChange={setSpeed}
            onReset={() => { setFramework("React"); setEngine("CSS"); setChanged({}); setSpeed(1); setReset(run => run + 1) }} />
        }
      >
        <div className="ig-stage" data-demo={slug} data-framework={framework.toLowerCase()} data-engine={engine.toLowerCase()}>
          <div data-agent-preview-content key={item + reset + JSON.stringify(attributes)} {...attributes} style={style as CSSProperties}>
            {framework === "React" && engine === "CSS" ? <Demo /> : <NativeDemo slug={slug} item={item} />}
          </div>
        </div>
      </Playground>
      <div className="ig-sequence">
        <Link href="/docs/interactions" className="ig-counter"><span>{numberOf(index)} / {interactions.length}</span>All interactions</Link>
        <div>
          {previous && <Link href={interactionPath(previous.slug)} aria-label={"Previous interaction, " + previous.title} title={previous.title}><ArrowLeft size={16} /></Link>}
          <Link className="ig-next" href={next ? interactionPath(next.slug) : "/docs/interactions"}><span>{next ? next.title : "All interactions"}</span><ArrowRight size={16} /></Link>
        </div>
      </div>
    </div>
  )
}
