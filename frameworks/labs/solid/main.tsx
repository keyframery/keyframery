import { createEffect, createSignal, onSettled } from "solid-js"
import { render } from "@solidjs/web"
import { connect, type GuitarApi, type Link } from "../../../labs/bridge"
import { GuitarLab, useGuitar, useGuitarState } from "./guitar"
import "./guitar.css"

function Bridge() {
  const api = useGuitar() as unknown as GuitarApi
  const status = useGuitarState(s => s.status)
  const [link, setLink] = createSignal<Link>("none")
  let bridge: ReturnType<typeof connect>
  onSettled(() => {
    bridge = connect(api, status(), setLink)
    return () => bridge?.close()
  })
  createEffect(status, value => bridge?.update(value))

  return (
    <>
      {link() !== "none" && (
        <div class="flex items-center gap-2 text-[12.5px] text-muted-foreground">
          <span class={link() === "connected" ? "size-1.5 rounded-full bg-emerald-500" : "size-1.5 rounded-full bg-amber-500"} />
          {link() === "connected" ? "Connected to your AI. Ask it to play something." : link() === "connecting" ? "Connecting to your AI…" : "Your AI disconnected. Waiting for it to come back."}
        </div>
      )}
    </>
  )
}

function App() {
  return (
    <main class="mx-auto flex min-h-svh w-full max-w-[1240px] flex-col gap-6 px-6 py-8">
      <header class="flex items-baseline justify-between gap-4">
        <div class="flex items-baseline gap-3">
          <span class="text-[15px] font-semibold tracking-tight">Keyframery Labs</span>
          <span class="text-[15px] text-muted-foreground">Guitar</span>
        </div>
      </header>
      <GuitarLab sampleBase="../samples" lookBase="../look">
        <Bridge />
      </GuitarLab>
      <footer class="mt-auto pt-6 text-[12px] text-muted-foreground">
        Guitar recordings: FluidR3 GM by Frank Wen, CC BY 3.0, via midi-js-soundfonts.
      </footer>
    </main>
  )
}

render(() => <App />, document.getElementById("root")!)
