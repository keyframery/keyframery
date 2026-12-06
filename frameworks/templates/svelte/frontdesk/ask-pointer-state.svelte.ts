/* What the Agent Pointer is doing, shared with the Ask widget: the approval it waits on, its status line,
   the frame it points at, and the modal or menu it works inside. React keeps the same object in a
   useSyncExternalStore; here it is one rune object. */
import { untrack } from "svelte"
import type { Attachment } from "svelte/attachments"

import type { ApprovalRequest } from "$lib/components/keyframery/approval"
import type { AgentPointerController } from "$lib/components/keyframery/agent-pointer"

export type PointerState = Parameters<Parameters<AgentPointerController["attach"]>[1]>[0]
export type PointerView = Pick<PointerState, "request" | "message" | "frame"> & { scope: HTMLElement | null }

// Raw: the request, frame and scope are the pointer's own objects, compared by identity.
let view = $state.raw<PointerView>({ request: undefined, message: "", frame: null, scope: null })

export function setAskPointerView(next: PointerView) {
  const current = untrack(() => view)
  if (current.request === next.request && current.message === next.message && current.frame === next.frame && current.scope === next.scope) return
  view = next
}

const reader: PointerView = {
  get request() { return view.request },
  get message() { return view.message },
  get frame() { return view.frame },
  get scope() { return view.scope },
}

export function useAskPointer(): PointerView {
  return reader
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

/** React's createPortal: moves the element into `target` and puts it back when it unmounts. */
export function portal(target: Element): Attachment {
  return (element) => {
    const marker = element.ownerDocument.createComment("")
    element.before(marker)
    target.append(element)
    return () => {
      if (marker.isConnected && element.isConnected) marker.replaceWith(element)
      else {
        element.remove()
        marker.remove()
      }
    }
  }
}
