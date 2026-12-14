import { createAgent } from "@ui-sdk/core/agent"
import type { GuitarStatus } from "@/labs/guitar/core"

const agent = createAgent({ allow: () => true })
const WAITS = new Set(["turnOnSound", "pluck", "strum", "playChords", "playTab", "playNotes", "playSong", "checkTuning"])

type Call = { type: "call"; id: string; method: string; args: unknown[] }

export type Link = "connecting" | "connected" | "closed" | "none"
export type GuitarApi = Record<string, (...args: unknown[]) => unknown>

/** Transport shared by both renderers. The CLI and audio engine speak the same protocol. */
export function connect(api: GuitarApi, status: GuitarStatus, setLink: (link: Link) => void) {
  const token = new URLSearchParams(location.search).get("token")
  if (!token) return
  let stopped = false
  let socket: WebSocket | undefined
  let retry: ReturnType<typeof setTimeout>
  const open = () => {
    setLink("connecting")
    const ws = new WebSocket(`ws://${location.host}/ws?token=${encodeURIComponent(token)}`)
    socket = ws
    ws.onopen = () => { setLink("connected"); ws.send(JSON.stringify({ type: "hello" })); ws.send(JSON.stringify({ type: "status", status })) }
    ws.onclose = () => {
      setLink("closed")
      if (!stopped) retry = setTimeout(open, 1500)
    }
    ws.onmessage = async (message) => {
      const call = JSON.parse(String(message.data)) as Call
      if (call.type !== "call") return
      const reply = (body: Record<string, unknown>) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify({ type: "result", id: call.id, ...body }))
      try {
        if (call.method === "__snapshot") return reply({ ok: true, result: agent.snapshot() })
        if (call.method === "__act") return reply({ ok: true, result: await agent.act(call.args[0] as Parameters<typeof agent.act>[0]) })
        if (typeof api[call.method] !== "function") return reply({ ok: false, error: `The guitar has no action "${call.method}".` })
        if (WAITS.has(call.method)) return reply({ ok: true, result: await api[call.method](...call.args) })
        const result = await agent.act({ steps: [{ ref: "Guitar", action: call.method, args: call.args }] })
        if (!result.ok) return reply({ ok: false, error: result.error?.message ?? "The step failed." })
        reply({ ok: true, result: result.steps[0]?.result })
      } catch (error) {
        reply({ ok: false, error: error instanceof Error ? error.message : String(error) })
      }
    }
  }
  open()
  return {
    close() { stopped = true; clearTimeout(retry); socket?.close() },
    update(next: GuitarStatus) {
      status = next
      if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "status", status }))
    },
  }
}
