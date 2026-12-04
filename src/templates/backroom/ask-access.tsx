"use client"

import * as React from "react"

import type { AskPermission, startAgent } from "./agent"
import type { AskMetadata } from "./ask-contract"

export const unavailableMessage = "Live Ask is unavailable right now."

export type AskAccess = {
  enabled: boolean
  status: "checking" | "ready" | "unavailable"
  waitMessage?: string
  controls?: React.ReactNode
  describeError?(problem: unknown): string | undefined
  footer?(metadata: readonly (AskMetadata | undefined)[], problem: unknown): React.ReactNode
  example?: {
    label: string
    request: string
    run(bridge: NonNullable<ReturnType<typeof startAgent>>, path: string, signal: AbortSignal, permission: AskPermission): Promise<string>
  }
}

export type AskAccessProps = {
  endpoint: string | null
  open: boolean
  children(access: AskAccess): React.ReactNode
}

function TemplateAskAccess({ endpoint, children }: AskAccessProps) {
  const [availableAt, setAvailableAt] = React.useState<string>()

  React.useEffect(() => {
    if (!endpoint) return
    const controller = new AbortController()
    void fetch(endpoint, { cache: "no-store", signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]) })
      .then(async (response) => {
        const available = response.ok && (await response.json())?.available === true
        if (!controller.signal.aborted) setAvailableAt(available ? endpoint : undefined)
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailableAt(undefined)
      })
    return () => controller.abort()
  }, [endpoint])

  const enabled = endpoint !== null && availableAt === endpoint
  return children({ enabled, status: enabled ? "ready" : "unavailable" })
}

export const AskAccessContext = React.createContext<React.ComponentType<AskAccessProps>>(TemplateAskAccess)
