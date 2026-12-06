"use client"

import { dispatch, type ChangeSource } from "@ui-sdk/core"
import { createAgent } from "@ui-sdk/react/agent"
import { elementOf } from "@ui-sdk/react/observe"

export function currentAgentSource(): ChangeSource {
  let source: ChangeSource = "programmatic"
  dispatch({
    options: () => ({ onReadSource: (_: null, details: { source: ChangeSource }) => { source = details.source } }),
  }, "onReadSource", null, { reason: "press" })
  return source
}

const unmarkedWrites = new Set(["appearance/set", "period/set", "notifications/read", "article/vote"])
type Agent = ReturnType<typeof createAgent>

declare global {
  interface Window {
    __kfAgent?: Agent
  }
}

let agent: Agent | undefined

/** Writes through the bridge require the same scoped grant as Backroom. Stage 2C installs
    its approval and task lifecycle here when it enables write tools. */
export function checkStoreWrite(source: ChangeSource, action: string) {
  if (source === "agent" && !unmarkedWrites.has(action)) {
    throw new Error("This change requires approval from the person.")
  }
  return { ask: false, confirmation: undefined as string | undefined }
}

export function startAgent() {
  if (typeof window === "undefined") return null
  agent ??= createAgent({
    allow(step) {
      const anchor = elementOf(step.ref)
      return !!anchor?.closest("[data-frontdesk]") && !anchor.closest("[data-agent-hidden]") && step.action !== "submit" && !step.confirm
    },
  })
  window.__kfAgent = agent
  return agent
}
