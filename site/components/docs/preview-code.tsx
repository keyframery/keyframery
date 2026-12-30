"use client"

import { Check, Copy, FileCode2, TriangleAlert } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { SITE } from "@site/lib/shared"
import { trackCopy } from "@site/lib/track-copy"

const HighlightedCode = React.lazy(() => import("fumadocs-ui/components/dynamic-codeblock").then(({ DynamicCodeBlock }) => ({ default: DynamicCodeBlock })))

/** Build the prompt only on click, using exactly the source the visitor can inspect. */
export function ExampleCopy({ code, promptFor, prompt, web }: { code: string; web?: boolean; promptFor?: string; prompt?: string }) {
  const [state, setState] = React.useState<"idle" | "copied" | "failed">("idle")
  React.useEffect(() => { setState("idle") }, [code, prompt])
  React.useEffect(() => {
    if (state === "idle") return
    const timer = window.setTimeout(() => setState("idle"), 2000)
    return () => window.clearTimeout(timer)
  }, [state])
  const isPrompt = Boolean(prompt || promptFor)
  const label = isPrompt ? "Copy prompt" : "Copy code"
  const message = state === "copied" ? "Copied" : state === "failed" ? "Copy failed" : label
  async function copy() {
    const text = prompt ?? (promptFor ? [
      `Use Keyframery’s ${promptFor} component in my ${web ? "Web Components" : "React"} project. Follow the project’s conventions and preserve its existing styles.`,
      `Read ${SITE}/docs/components/${promptFor}.mdx for the installation steps and API.`,
      web ? `Run npx keyframery add ${promptFor} --web and link keyframery.css once. See ${SITE}/docs/installation/web.mdx.` : `If needed, install @keyframery/${promptFor} and any companion components listed there with the shadcn CLI.`,
      "Adapt this configured example and verify its keyboard and reduced motion behavior.",
      "",
      code,
    ].join("\n") : code)
    try {
      await navigator.clipboard.writeText(text)
      if (isPrompt) trackCopy("agent_prompt_copy", "agent-prompt-button")
      setState("copied")
    } catch {
      setState("failed")
    }
  }
  return (
    <>
      <Button variant="ghost" size="sm" onClick={copy} className="kf-play-copy" data-copy={state}
        aria-label={isPrompt ? label : "Copy configured code"} title={isPrompt ? "Copy a prompt with this configured example" : label}>
        <span aria-hidden className="kf-play-icon">
          <Copy /><Check /><TriangleAlert />
        </span>
        <span className="grid">
          <span className="invisible col-start-1 row-start-1">{label}</span>
          <span className="col-start-1 row-start-1">{message}</span>
        </span>
      </Button>
      <span className="sr-only" role="status">{state === "idle" ? "" : state === "failed" ? "Clipboard unavailable. Select the code to copy it." : isPrompt ? "Prompt copied" : "Configured code copied"}</span>
    </>
  )
}

/** Highlighting loads only for Code. */
export function PreviewCode({ code, changed, lang = "tsx" }: { code: string; changed: boolean; lang?: string }) {
  const plain = <pre className="m-0 overflow-auto p-5 text-[13px] leading-6"><code>{code}</code></pre>
  return (
    <section aria-label="Configured example code" data-preview-code className="min-w-0">
      <div className="kf-play-file">
        <span><FileCode2 aria-hidden className="size-3.5" /> example.{lang}</span>
        {changed && <span>Your configuration</span>}
        <ExampleCopy code={code} />
      </div>
      <div className="kf-play-source max-h-[520px] min-h-[320px] overflow-auto text-[13px] [&_figure]:my-0 [&_figure]:rounded-none [&_figure]:border-0 [&_pre]:text-[13px]">
        <React.Suspense fallback={plain}>
          <HighlightedCode code={code} lang={lang} codeblock={{ allowCopy: false }} options={{ themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" } }} />
        </React.Suspense>
      </div>
    </section>
  )
}
