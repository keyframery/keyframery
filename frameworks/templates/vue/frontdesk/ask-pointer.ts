/* The Agent Pointer around Ask (React's ask-pointer.tsx): the shared view the widget reads, the approval verbs,
   and the parts in ask/. */
import { shallowRef, type ShallowRef } from "vue"

import type { AgentPointerController } from "@/components/keyframery/agent-pointer"
import type { ApprovalRequest } from "@/components/keyframery/approval"

export type PointerState = Parameters<Parameters<AgentPointerController["attach"]>[1]>[0]
export type PointerView = Pick<PointerState, "request" | "message" | "frame"> & { scope: HTMLElement | null }
const idle: PointerView = { request: undefined, message: "", frame: null, scope: null }
const view = shallowRef<PointerView>(idle)

export function useAskPointer(): Readonly<ShallowRef<PointerView>> {
  return view
}

export function setAskPointerView(next: PointerView) {
  const now = view.value
  if (now.request === next.request && now.message === next.message && now.frame === next.frame && now.scope === next.scope) return
  view.value = next
}

export function approvalVerb(request: ApprovalRequest) {
  const verbs: Record<string, string> = {
    Adds: "Add", Archives: "Archive", Cancels: "Cancel",
    Changes: "Apply change", Clears: "Clear", Connects: "Connect", Completes: "Complete task", Creates: "Create", Deletes: "Delete",
    Disconnects: "Disconnect", Enables: "Enable", Hides: "Hide",
    Imports: "Import", Invites: "Send invite", Makes: "Apply setting", Marks: "Mark", Matches: "Use system theme",
    Opens: "Open and mark read", Pauses: "Pause", Posts: "Post reply", Publishes: "Publish",
    Refunds: "Issue refund", Removes: "Remove", Reopens: "Reopen", Replaces: "Replace", Revokes: "Revoke", Requests: "Send request",
    Resets: "Reset", Restores: "Restore", Saves: "Save", Sends: "Send", Sets: "Apply setting",
    Signs: request.title.startsWith("Signs in") ? "Sign in" : "Sign out",
    Subscribes: "Subscribe", Switches: "Switch", Turns: "Apply setting", Unsubscribes: "Unsubscribe",
    Updates: "Update", Verifies: "Verify",
  }
  return verbs[request.title.split(" ")[0]] ?? "Confirm change"
}

export { default as AskPointer } from "./ask/AskPointer.vue"
export { default as AskDecision } from "./ask/AskDecision.vue"
export { default as AskRunControls } from "./ask/AskRunControls.vue"
