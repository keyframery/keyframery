/* The page `npx keyframery guitar` opens. It holds the guitar and a bridge: the local MCP server
   sends tool calls over a WebSocket on 127.0.0.1, and this page runs them on the guitar. Settings
   go through UI SDK's agent bridge (`act`), so they arrive as agent changes like any other; playing
   calls the guitar's api directly and waits, so the report of what was heard comes back. */

import * as React from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"

import "../src/index.css"
import { GuitarLab, useGuitar, useGuitarState } from "@/labs/guitar/ui"

const agent = createAgent({ allow: () => true })
const WAITS = new Set(["turnOnSound", "pluck", "strum", "playChords", "playTab", "playNotes", "playSong", "checkTuning"])

type Call = { type: "call"; id: string; method: string; args: unknown[] }

function Bridge() {
  const api = useGuitar() as unknown as Record<string, (...args: unknown[]) => unknown>
  const status = useGuitarState(s => s.status)
  const [link, setLink] = React.useState<"connecting" | "connected" | "closed" | "none">("none")
  const socket = React.useRef<WebSocket | null>(null)
  const latest = React.useRef(status)
  latest.current = status

  React.useEffect(() => {
    const token = new URLSearchParams(location.search).get("token")
    if (!token) return
    let stopped = false
    let retry: ReturnType<typeof setTimeout>
    const open = () => {
      setLink("connecting")
      const ws = new WebSocket(`ws://${location.host}/ws?token=${encodeURIComponent(token)}`)
      socket.current = ws
      ws.onopen = () => { setLink("connected"); ws.send(JSON.stringify({ type: "hello" })); ws.send(JSON.stringify({ type: "status", status: latest.current })) }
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
    return () => { stopped = true; clearTimeout(retry); socket.current?.close() }
  }, [api])

  React.useEffect(() => {
    const ws = socket.current
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "status", status }))
  }, [status])

  if (link === "none") return null
  return (
    <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
      <span className={link === "connected" ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-amber-500"} />
      {link === "connected" ? "Connected to your AI. Ask it to play something." : link === "connecting" ? "Connecting to your AI…" : "Your AI disconnected. Waiting for it to come back."}
    </div>
  )
}

function App() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[1240px] flex-col gap-6 px-6 py-8">
      <header className="flex items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="text-[15px] font-semibold tracking-tight">Keyframery Labs</span>
          <span className="text-[15px] text-muted-foreground">Guitar</span>
        </div>
      </header>
      <GuitarLab sampleBase="./samples" lookBase="./look">
        <Bridge />
      </GuitarLab>
      <footer className="mt-auto pt-6 text-[12px] text-muted-foreground">
        Guitar recordings: FluidR3 GM by Frank Wen, CC BY 3.0, via midi-js-soundfonts.
      </footer>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
