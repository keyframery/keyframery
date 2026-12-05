"use client"

import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock"
import * as React from "react"

const HighlightedCode = React.lazy(() => import("fumadocs-ui/components/dynamic-codeblock").then(({ DynamicCodeBlock }) => ({ default: DynamicCodeBlock })))
const themes = { light: "github-light-high-contrast", dark: "github-dark-high-contrast" }

type RegistryPayload = { files?: { path?: string; target?: string; content?: string }[] }
const registryCache = new Map<string, Promise<RegistryPayload>>()

function loadRegistry(name: string): Promise<RegistryPayload> {
  const existing = registryCache.get(name)
  if (existing) return existing
  const pending = fetch(`/r/${name}.json?docs`).then((res) => {
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return res.json() as Promise<RegistryPayload>
  })
  registryCache.set(name, pending)
  return pending
}

/**
 * Loads a Manual-install source file on demand from the static `/r/<registry>.json` asset
 * when its accordion enters view. Keeping source files out of the prerendered HTML/RSC payload
 * shrinks every component page's ISR read units and Fast Origin Transfer without changing the UI.
 */
export function RegistryCode({ registry, file, lang }: { registry: string; file: string; lang: string }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [visible, setVisible] = React.useState(false)
  const [code, setCode] = React.useState<string | null>(null)
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    const element = ref.current
    if (!element || visible) return
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver((entries) => entries.some((entry) => entry.isIntersecting) && setVisible(true), { rootMargin: "200px" })
    observer.observe(element)
    return () => observer.disconnect()
  }, [visible])

  React.useEffect(() => {
    if (!visible || code !== null) return
    let alive = true
    loadRegistry(registry)
      .then((payload) => {
        if (!alive) return
        const match = (payload.files ?? []).find((entry) => entry.path?.endsWith(file) || entry.target?.endsWith(file))
        if (match?.content) setCode(match.content.trimEnd())
        else setFailed(true)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [visible, code, registry, file])

  if (code !== null) {
    const plain = (
      <CodeBlock className="my-0">
        <Pre>
          <code>{code}</code>
        </Pre>
      </CodeBlock>
    )
    return (
      <div ref={ref} data-registry-code="loaded">
        <React.Suspense fallback={plain}>
          <HighlightedCode code={code} lang={lang} options={{ themes }} />
        </React.Suspense>
      </div>
    )
  }

  return (
    <div ref={ref} data-registry-code={failed ? "error" : "idle"} className="rounded-lg border bg-fd-card px-4 py-3 text-[12px] text-muted-foreground">
      {failed ? (
        <>
          Could not load source. View raw JSON at{" "}
          <a href={`/r/${registry}.json`} className="underline underline-offset-4">
            /r/{registry}.json
          </a>
          .
        </>
      ) : (
        `Loading ${file}…`
      )}
    </div>
  )
}
