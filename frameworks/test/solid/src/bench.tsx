import { render } from "@solidjs/web"
import type { JSX } from "@solidjs/web"

const examples = import.meta.glob<{ default: () => JSX.Element }>("../../../bench/examples/solid/*/*.tsx")
const id = location.hash.slice(2)
const host = document.getElementById("app")!

async function mount() {
  const load = examples[`../../../bench/examples/solid/${id}.tsx`]
  if (!load) throw new Error(`no Solid example ${id}`)
  const { default: Example } = await load()
  render(() => (
    <main data-bench-stage class="flex min-h-screen justify-center bg-background px-10 py-16 text-foreground">
      <div data-bench-example={id} class="flex w-[640px] justify-center">
        <Example />
      </div>
    </main>
  ), host)
  requestAnimationFrame(() => { document.documentElement.dataset.benchReady = "ok" })
}

mount().catch((error) => {
  host.dataset.benchError = "load"
  host.textContent = String(error)
  document.documentElement.dataset.benchReady = "error"
})
