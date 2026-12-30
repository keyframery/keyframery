"use client"

import { Download } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { CopyButton, EnginePicker, FrameworkPicker, Install } from "@site/components/docs/install-block"
import { LazyCode } from "@site/components/docs/lazy-code"
import { interactionTarget } from "@site/lib/interaction-code"
import { SITE } from "@site/lib/shared"
import { frameworks, useInteractionOptions } from "./options"
import "./gallery.css"

type Bundle = { dependencies: string[]; files: { name: string; content: string }[]; assets: string[] }

export function InteractionInstall({ slug }: { slug: string }) {
  return (
    <Install data={{ frameworks: frameworks.map((name) => interactionTarget(SITE, slug, name)) }}>
      <p>Install the dependencies shown under <a href="#source-code">Source code</a> and download the source.
        Place the files together in your components folder. If the download includes a <code>public/demo</code> folder,
        copy it into your app’s public directory.</p>
    </Install>
  )
}

export function InteractionSource({ slug, collection = "interactions" }: { slug: string; collection?: "blocks" | "interactions" }) {
  const { framework, setFramework, engine, setEngine, item, relay } = useInteractionOptions(slug)
  const path = "/r/" + collection + "/" + item
  return (
    <section className="ig-source kf-install not-prose" aria-label="Source files">
      {relay}
      <div className="kf-install-bar">
        <FrameworkPicker names={frameworks} value={framework} onChange={setFramework} />
        <EnginePicker value={engine} onChange={setEngine} />
        <a className="ig-code" href={path + ".tar.gz"} download><Download size={15} />Download source</a>
      </div>
      <SourceFiles path={path} key={path} />
    </section>
  )
}

function SourceFiles({ path }: { path: string }) {
  const [bundle, setBundle] = useState<Bundle>()
  const [failed, setFailed] = useState(false)
  const [selected, setSelected] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch(path + ".json?docs", { signal: controller.signal })
      .then((result) => {
        if (!result.ok) throw new Error("Source unavailable")
        return result.json()
      })
      .then((files) => { if (!controller.signal.aborted) setBundle(files) })
      .catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [path])
  if (failed) return <p role="alert">Couldn’t load the source files. Reload this page to try again.</p>
  if (!bundle) return <p role="status">Loading source…</p>
  const file = bundle.files[selected]
  const command = "npm install " + bundle.dependencies.join(" ")
  return (
    <>
      <div className="ig-command"><code>{command}</code><CopyButton text={command} /></div>
      <p className="ig-use">
        {path.includes("/web/") ? "Register the custom element by importing" : "Import the default component from"} <code>{bundle.files[0].name}</code>. Keep the source files together.
        {bundle.assets.length > 0 && <> Copy the included <code>public/demo</code> folder to your app’s public directory, keeping the <code>/demo</code> paths.</>}
      </p>
      <div className="ig-tabs">
        <div role="group" aria-label="File">
          {bundle.files.map(({ name }, i) => (
            <Button size="sm" key={name} variant="ghost" aria-pressed={selected === i} onClick={() => setSelected(i)}>{name}</Button>
          ))}
        </div>
      </div>
      <LazyCode key={file.name} code={file.content} lang={file.name.split(".").at(-1)!} />
    </>
  )
}
