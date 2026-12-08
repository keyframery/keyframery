import { createParts, type PrimitiveHandle } from "@ui-sdk/svelte/primitive"
import { getContext } from "svelte"

import { approval } from "$lib/components/keyframery/core/approval-core"

export function useApproval() {
  const handle = getContext<PrimitiveHandle<typeof approval> | undefined>(approval)
  if (!handle) throw new Error("Approval parts must be inside <Approval>.")
  return handle
}

export const parts = createParts(approval, {
  root: "div", icon: "span", title: "div", description: "p", target: "div",
  risk: "span", details: "div", body: "div", actions: "div", summary: "div",
})
