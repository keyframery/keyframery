/** Optional, read-only Ask client for a same-origin Keyframery Ask route.
 * Each question owns one snapshot. Never let a model drive forms or writes.
 */
import { createSignal, onSettled } from "solid-js"
import { createAgent } from "@ui-sdk/solid/agent"
import { elementOf } from "@ui-sdk/solid/observe"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"

type AskOptions = {
  template: "backroom" | "frontdesk"
  endpoint: string
  content: () => HTMLElement
}
type Message = {
  id: string
  role: "user" | "assistant"
  parts: object[]
  metadata?: { continuation: string }
}
const redact = (text: string) => text
  .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[email]")
  .replace(/\b(?:\d[ -]?){13,19}\b/g, "[card number]")

function observe(root: HTMLElement) {
  const bridge = createAgent({ allow: () => false })
  const controls = bridge.snapshot().flatMap(entry => {
    if (entry.offPage || !entry.label || !entry.ref) return []
    const el = elementOf(entry.ref)
    if (!el || !root.contains(el) || el.closest("form")) return []
    return [{ component: entry.component, label: redact(entry.label).slice(0, 120) }]
  })
  const rows = Array.from(root.querySelectorAll<HTMLElement>("h1, h2, p, tr, dt, dd"))
    .filter(el => !el.closest("form") && el.getClientRects().length > 0)
    .map(el => redact(el.innerText.trim()).slice(0, 220)).filter(Boolean)
  return { controls: controls.slice(0, 20), text: rows.slice(0, 40) }
}

async function reply(props: AskOptions, question: string, signal: AbortSignal) {
  const endpoint = new URL(props.endpoint, location.href)
  if (endpoint.origin !== location.origin) throw new Error("Ask needs a same-origin endpoint")
  const view = observe(props.content())
  const messages: Message[] = [{ id: crypto.randomUUID(), role: "user", parts: [{ type: "text", text: redact(question) }] }]
  const context = "Read-only view. Answer from the displayed figures and the snapshot. No actions are available.\n" + view.text.join("\n").slice(0, 630)
  for (let step = 0; step < 4; step++) {
    const response = await fetch(endpoint, {
      method: "POST", signal, redirect: "error", headers: { "content-type": "application/json" },
      body: JSON.stringify({ template: props.template, messages, context }),
    })
    if (!response.ok) throw new Error("Ask unavailable")
    const assistant: Message = { id: crypto.randomUUID(), role: "assistant", parts: [] }
    let answer = ""
    // AI SDK UI-message streams carry one JSON chunk per SSE data line.
    for (const line of (await response.text()).split(/\r?\n/)) {
      if (!line.startsWith("data:")) continue
      const payload = line.slice(5).trim()
      if (!payload || payload === "[DONE]") continue
      const chunk = JSON.parse(payload)
      if (chunk.type === "error") throw new Error("Ask unavailable")
      if (chunk.type === "text-delta") answer += chunk.delta
      if (chunk.type === "finish" && chunk.messageMetadata?.continuation)
        assistant.metadata = { continuation: chunk.messageMetadata.continuation }
      if (chunk.type === "tool-input-available" && ["snapshot", "query", "act"].includes(chunk.toolName)) {
        const find = String(chunk.input?.text ?? "").toLowerCase()
        const output = chunk.toolName === "act" ? { error: "Read-only view. No changes were made." }
          : chunk.toolName === "query" ? { text: view.text.filter(row => row.toLowerCase().includes(find)) } : view
        assistant.parts.push({ type: "tool-" + chunk.toolName, state: "output-available", toolCallId: chunk.toolCallId, input: chunk.input, output })
      }
    }
    if (!assistant.metadata || !assistant.parts.length) return answer || "Try a question about the visible page."
    messages.push(assistant)
  }
  return "Ask reached its limit. Try a more specific question."
}

export function Ask(props: AskOptions) {
  const [open, setOpen] = createSignal(false)
  const [answer, setAnswer] = createSignal("")
  const [busy, setBusy] = createSignal(false)
  let active: AbortController | undefined
  onSettled(() => () => active?.abort())
  const send = async (form: HTMLFormElement) => {
    const question = String(new FormData(form).get("question") ?? "").trim()
    if (!question || busy()) return
    active = new AbortController()
    setBusy(true)
    setAnswer("")
    try {
      setAnswer(await reply(props, question, AbortSignal.any([active.signal, AbortSignal.timeout(45000)])))
    } catch {
      setAnswer(active.signal.aborted ? "Stopped." : "Ask is unavailable. Check your endpoint and try again.")
    } finally {
      active = undefined
      setBusy(false)
    }
  }
  return <>
    <Button variant="ghost" onClick={() => setOpen(true)}>Ask</Button>
    <Dialog open={open()} onOpenChange={value => { if (!value) active?.abort(); setOpen(value) }}>
      <DialogBackdrop />
      <DialogContent>
        <div class="flex items-center justify-between"><DialogTitle>Ask about this page</DialogTitle><DialogClose>Close</DialogClose></div>
        <p class="text-sm text-muted-foreground">Sending shares your question and the visible page summary with your configured assistant. Ask can read this page only.</p>
        <form class="grid gap-3" onSubmit={event => { event.preventDefault(); void send(event.currentTarget) }}>
          <Input name="question" aria-label="Question" placeholder="What stands out?" required maxlength={400} />
          {busy() ? <Button type="button" onClick={() => active?.abort()}>Stop</Button> : <Button type="submit" variant="primary">Send question</Button>}
        </form>
        <p class="max-h-[35dvh] overflow-auto text-sm whitespace-pre-line" role="status">{busy() ? "Reading the page…" : answer()}</p>
      </DialogContent>
    </Dialog>
  </>
}
