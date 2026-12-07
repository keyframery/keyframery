import { isFrontdeskRef, runAskSteps } from "./agent"
import type { AskAccess } from "./ask-access"

const title = "Confirm kickoff attendees"

/** The sample uses the same control, approval and Undo as the live request. */
type Example = NonNullable<AskAccess["example"]>["run"]

export async function playExample(...[bridge, path, signal, permission, overview]: [...Parameters<Example>, string]) {
  if (path !== "/") {
    const sidebar = bridge.snapshot().find(({ ref, component, openMobile }) =>
      isFrontdeskRef(ref) && component === "sidebar" && openMobile === false)
    const steps = sidebar && window.matchMedia("(max-width: 767px)").matches
      ? [{ ref: sidebar.ref, action: "setOpenMobile", args: [true] }, { ref: overview, action: "press" }]
      : [{ ref: overview, action: "press" }]
    const opened = await runAskSteps(bridge, { steps }, signal, permission)
    if (!opened.ok) return "Open Overview to try this example."
  }
  const matches = await bridge.query({ text: title, kind: "checkbox", closed: false })
  const task = Array.isArray(matches) && matches.find(({ ref }) => isFrontdeskRef(ref))
  if (!task) return "The kickoff task isn't available with your current role."
  if (task.checked) return "The kickoff attendees task is already marked complete."
  const result = await runAskSteps(bridge, { steps: [{ ref: task.ref, action: "setChecked", args: [true] }] }, signal, permission)
  return result.ok ? "The kickoff attendees task is marked complete." :
    result.error?.message.includes("The person said no") ? "You declined the change." : "The task was left unchanged."
}
