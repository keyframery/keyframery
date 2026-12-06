"use client"

import type { ReactNode } from "react"

/** Stage 2C supplies its provider and launcher here. Mounted inside the store, router and direction. */
export function AskSlot({ children }: { endpoint: string | null; children: ReactNode }) {
  return children
}
