"use client"

import * as React from "react"
import type { AgentStep } from "@ui-sdk/react/agent"

import { createAgentPreviewSession, emptyAgentPreview, type AgentPreviewSession } from "@/lib/agent-preview"

export function useAgentPreview(scope: React.RefObject<HTMLElement | null>) {
  const session = React.useRef<AgentPreviewSession | null>(null)
  const [state, setState] = React.useState(emptyAgentPreview)
  React.useEffect(() => {
    const canvas = scope.current
    if (!canvas) return
    function connect() {
      session.current?.destroy()
      const current = createAgentPreviewSession(canvas!)
      session.current = current
      const changed = () => setState(current.getSnapshot())
      current.subscribe(changed)
      changed()
    }
    connect()
    canvas.addEventListener("keyframery:preview-runtime", connect)
    return () => {
      canvas.removeEventListener("keyframery:preview-runtime", connect)
      session.current?.destroy()
      session.current = null
    }
  }, [scope])

  const refresh = React.useCallback(() => { void session.current?.refresh() }, [])
  const query = React.useCallback((ref: string) => session.current?.query(ref) ?? Promise.resolve({ error: "This preview is not ready yet." }), [])
  const act = React.useCallback((step: AgentStep) => session.current?.act(step) ?? Promise.resolve({ ok: false, error: { message: "This preview is not ready yet." } }), [])
  return { ...state, refresh, query, act }
}
