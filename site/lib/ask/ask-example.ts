import { runAskSteps, type AskPermission, type startAgent } from "@/templates/backroom/agent"

type Bridge = NonNullable<ReturnType<typeof startAgent>>
type Step = Parameters<Bridge["act"]>[0]["steps"][number]

const product = "Pebble shore"
const variant = "50×70 cm · Black frame"
const shipment = `Receives 12 units of ${product}, ${variant} from Nore Valley Framing`

/** A recording of the bridge steps for the sample shipment. Resolve fresh refs on each screen. */
export async function playReceipt(bridge: Bridge, path: string, signal: AbortSignal, permission: AskPermission) {
  const act = (steps: Step[]) => runAskSteps(bridge, { steps }, signal, permission)
  const unavailable = "The sample shipment is no longer available in this tab."
  const failed = "The recorded example could not complete on this screen."

  if (path !== "/inventory") {
    const inventory = async () => {
      const entries = await bridge.query({ text: "Inventory", kind: "button", closed: false })
      return Array.isArray(entries) ? entries.find((entry) => entry.label === "Inventory" && entry.actions.includes("press")) : undefined
    }
    let link = await inventory()
    if (!link) {
      const sidebar = bridge.snapshot().find((entry) => entry.label === "Open sidebar" && entry.actions.includes("press"))
      if (!sidebar || !(await act([{ ref: sidebar.ref, action: "press" }])).ok) return failed
      link = await inventory()
    }
    if (!link || !(await act([{ ref: link.ref, action: "press" }])).ok) return failed
  }

  const screen = bridge.snapshot()
  const table = screen.find((entry) => entry.component === "data-table" && entry.label === "Inventory")
  const show = screen.find((entry) => entry.label === "Show" && entry.actions.includes("setValue"))
  if (!table || !show) return failed
  const filters: Step[] = [
    { ref: show.ref, action: "setValue", args: ["all"] },
    { ref: table.ref, action: "resetFilters" },
    { ref: table.ref, action: "setSearch", args: [product] },
  ]
  if (!(await act(filters)).ok) return failed

  const row = bridge.snapshot().find((entry) => entry.component === "button" && entry.label?.startsWith(`Adjust stock, ${product}, ${variant},`))
  if (!row || !(await act([{ ref: row.ref, action: "press" }])).ok) return failed
  const save = bridge.snapshot().find((entry) => entry.label === "Save" && entry.confirm?.startsWith(shipment))
  if (!save) return unavailable

  const result = await act([{ ref: save.ref, action: "press" }])
  if (result.ok) return "The shipment is cleared from Incoming for the 50×70 cm black-frame variant."
  return result.error?.message.includes("The person said no") ? "You declined the change." : failed
}
