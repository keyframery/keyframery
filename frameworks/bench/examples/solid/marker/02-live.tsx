import { createSignal, onCleanup } from "solid-js"
import { Button } from "@/components/keyframery/button"
import { Marker, MarkerContent, MarkerIcon } from "@/components/keyframery/marker"

export default function MarkerLive() {
  const [pending, setPending] = createSignal(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  return (
    <div class="flex w-full max-w-[360px] flex-col items-start gap-4">
      <Marker live pending={pending()}>
        <MarkerIcon>{pending() ? <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-loader-circle lucide-loader-2 animate-spin motion-reduce:animate-none" aria-hidden="true"><path d="M21 12a9 9 0 1 1-6.219-8.56"></path></svg> : <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>}</MarkerIcon>
        <MarkerContent>{pending() ? "Exporting 214 invoices" : "Export ready, 214 invoices"}</MarkerContent>
      </Marker>
      <Button
        size="sm"
        onClick={() => {
          setPending(true)
          clearTimeout(timer)
          timer = setTimeout(() => setPending(false), 2400)
        }}
      >
        Export again
      </Button>
    </div>
  )
}
