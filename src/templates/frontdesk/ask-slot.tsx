"use client"

import type { ReactNode } from "react"

import { AskProvider } from "./ask"
import { AskWidget } from "./ask-panel"
import { AskPointer } from "./ask-pointer"

export function AskSlot({ endpoint, children }: { endpoint: string | null; children: ReactNode }) {
  return (
    <AskProvider endpoint={endpoint}>
      {children}
      <AskWidget />
      <AskPointer />
    </AskProvider>
  )
}
