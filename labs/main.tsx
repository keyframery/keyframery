/* The page `npx keyframery guitar` opens. It holds the guitar and a bridge: the local MCP server
   sends tool calls over a WebSocket on 127.0.0.1, and this page runs them on the guitar. Settings
   go through UI SDK's agent bridge (`act`), so they arrive as agent changes like any other; playing
   calls the guitar's api directly and waits, so the report of what was heard comes back. */

import * as React from "react"
import { createRoot } from "react-dom/client"
import { connect, type GuitarApi, type Link } from "./bridge"
import { GuitarElement } from "./web-guitar"

import "../src/index.css"
import { GuitarLab, useGuitar, useGuitarState } from "@/labs/guitar/ui"

function Bridge() {
  const api = useGuitar() as unknown as GuitarApi
  const status = useGuitarState(s => s.status)
  const [link, setLink] = React.useState<Link>("none")
  const bridge = React.useRef<ReturnType<typeof connect>>(undefined)
  const latest = React.useRef(status)
  latest.current = status

  React.useEffect(() => {
    bridge.current = connect(api, latest.current, setLink)
    return () => bridge.current?.close()
  }, [api])

  React.useEffect(() => { bridge.current?.update(status) }, [status])

  if (link === "none") return null
  return (
    <div className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
      <span className={link === "connected" ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-amber-500"} />
      {link === "connected" ? "Connected to your AI. Ask it to play something." : link === "connecting" ? "Connecting to your AI…" : "Your AI disconnected. Waiting for it to come back."}
    </div>
  )
}

const Instrument = new URLSearchParams(location.search).get("renderer") === "web" ? GuitarElement : GuitarLab

function App() {
  return (
    <main className="mx-auto flex min-h-svh w-full max-w-[1240px] flex-col gap-6 px-6 py-8">
      <header className="flex items-baseline justify-between gap-4">
        <div className="flex items-baseline gap-3">
          <span className="text-[15px] font-semibold tracking-tight">Keyframery Labs</span>
          <span className="text-[15px] text-muted-foreground">Guitar</span>
        </div>
      </header>
      <Instrument sampleBase="./samples" lookBase="./look">
        <Bridge />
      </Instrument>
      <footer className="mt-auto pt-6 text-[12px] text-muted-foreground">
        Guitar recordings: FluidR3 GM by Frank Wen, CC BY 3.0, via midi-js-soundfonts.
      </footer>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(<App />)
