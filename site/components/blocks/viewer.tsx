"use client"

import { Download, Maximize2, Minimize2 } from "lucide-react"
import dynamic from "next/dynamic"
import Link from "next/link"
import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from "react"

import { motionStyle, usePreference } from "@/components/ui/preferences"
import { Customize } from "@/lib/customize"
import { engines, Install } from "@site/components/docs/install-block"
import { Playground } from "@site/components/docs/playground"
import { ExampleCopy, PreviewCode } from "@site/components/docs/preview-code"
import { usePlaygroundSettings } from "@site/components/docs/use-playground-settings"
import { NativeDemo } from "@site/components/interactions/interaction-preview"
import { InteractionSource } from "@site/components/interactions/interaction-source"
import { frameworks, useInteractionOptions } from "@site/components/interactions/options"
import { blockControls } from "@site/lib/block-controls"
import { blocks, type Block } from "@site/lib/blocks"
import { interactionExample, interactionTarget } from "@site/lib/interaction-code"
import { SITE } from "@site/lib/shared"
import "./blocks.css"

// React with CSS is part of the page, so the block is there before any script loads
const demos: Record<Block["slug"], ComponentType> = {
  // Its headline is an h1, and the served page already has one
  "in-common": dynamic(() => import("@/blocks/in-common"), { ssr: false }),
  "photo-brief": dynamic(() => import("@/blocks/photo-brief")),
  waitlist: dynamic(() => import("@/blocks/waitlist")),
}

const platform = {
  framework: { type: "select", label: "Framework", options: frameworks, default: "React" },
  engine: { type: "select", label: "Motion engine", options: engines, default: "CSS" },
} as const

function useOrigin() {
  const [origin, setOrigin] = useState(SITE)
  useEffect(() => setOrigin(location.origin), [])
  return origin
}

export function BlockInstall({ slug }: Pick<Block, "slug">) {
  const origin = useOrigin()
  return (
    <Install data={{ frameworks: frameworks.map(name => interactionTarget(origin, slug, name, "blocks")) }}>
      <p>Install the dependencies listed under <a href="#source-code">Source code</a>, then download the source.
        Keep all files in the same folder and import the default export shown under <a href="#usage">Usage</a>.</p>
    </Install>
  )
}

export function BlockSource({ slug }: Pick<Block, "slug">) {
  return <InteractionSource slug={slug} collection="blocks" />
}

export function BlockPreview({ slug }: Pick<Block, "slug">) {
  const block = blocks.find(b => b.slug === slug)!
  return <BlockPlayground key={slug} block={block} />
}

function BlockPlayground({ block }: { block: Block }) {
  const { slug, title } = block
  const Demo = demos[slug]
  const { framework, setFramework, engine, setEngine, item, relay } = useInteractionOptions(slug)
  const controls = blockControls[slug]
  const { value: preset } = usePreference(motionStyle)
  const { values, setChanged, speed, setSpeed, customized } = usePlaygroundSettings("blocks/" + slug, controls)
  const [reset, setReset] = useState(0)
  const surface = useRef<HTMLDivElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [canExpand, setCanExpand] = useState(false)
  useEffect(() => {
    setCanExpand(document.fullscreenEnabled)
    const update = () => setExpanded(document.fullscreenElement === surface.current)
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])
  const origin = useOrigin()
  const target = interactionTarget(origin, slug, framework, "blocks")
  const { code, lang, attributes, style } = interactionExample(slug, framework, speed, controls, values, preset)
  const prompt = [
    "Add the Keyframery " + title + " block to my " + framework + " project with " + engine + ".",
    "Read " + origin + "/docs/blocks/" + slug + ".mdx for behavior and integration details.",
    "Install with " + (engine === "Motion" ? target.motion : target).command,
    "Use this configuration. Keep keyboard support, reduced motion and responsive layouts. Use sample data until a real data source is configured.", "", code,
  ].join("\n")

  return (
    <div ref={surface} className="ig-view kb-view not-prose">
      {relay}
      <Playground
        slug={slug} installHref="#installation" onReplay={() => setReset(n => n + 1)}
        action={<ExampleCopy code={code} prompt={prompt} />}
        code={<PreviewCode code={code} lang={lang} changed={customized || preset !== "subtle"} />}
        afterPreview={
          <div className="ig-sequence">
            <Link href="/docs/blocks" className="ig-counter">All blocks</Link>
            <div>
              {canExpand && <button type="button" className="ig-code" onClick={() => expanded ? document.exitFullscreen() : surface.current?.requestFullscreen()}>
                {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}{expanded ? "Exit full screen" : "Full screen"}
              </button>}
              <a className="ig-code" href={"/r/blocks/" + item + ".tar.gz"} download><Download size={15} />Download source</a>
            </div>
          </div>
        }
        customize={
          <Customize className="kf-play-adjust" controls={{ ...platform, ...controls }} values={{ framework, engine, ...values }}
            onChange={(key, value) => {
              if (key === "framework") setFramework(String(value))
              else if (key === "engine") setEngine(value === "Motion" ? "Motion" : "CSS")
              else setChanged(current => ({ ...current, [key]: value }))
            }}
            speed={speed} onSpeedChange={setSpeed}
            onReset={() => { setFramework("React"); setEngine("CSS"); setChanged({}); setSpeed(1); setReset(n => n + 1) }} />
        }
      >
        <div className="ig-stage kb-stage" data-block={slug} data-framework={framework} data-engine={engine}>
          <div data-agent-preview-content key={item + reset} {...attributes} lang={attributes.lang ?? "en"} style={style as CSSProperties}>
            {framework === "React" && engine === "CSS" ? <Demo /> : <NativeDemo collection="blocks" slug={slug} item={item} />}
          </div>
        </div>
      </Playground>
    </div>
  )
}
