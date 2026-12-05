import { useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"

import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { createRichTextProof } from "./rich-text-editor-proof"

const examples = {
  document: () => import("@/examples/rich-text-editor/01-document"),
  comment: () => import("@/examples/rich-text-editor/02-comment-composer"),
}

export async function mountRichTextProof() {
  const name = new URLSearchParams(window.location.search).get("example")
  const loadExample = name === "document" || name === "comment" ? examples[name] : null
  if (loadExample) {
    const { default: Example } = await loadExample()
    const host = document.createElement("main")
    host.className = "mx-auto w-full max-w-5xl p-4"
    document.body.append(host)
    createRoot(host).render(<Example />)
    return
  }
  const fixture = createRichTextProof()
  const host = document.createElement("main")
  host.className = "mx-auto w-full max-w-4xl p-4"
  host.dataset.richTextProof = ""
  document.querySelector<HTMLElement>("#root")?.setAttribute("hidden", "")
  document.body.append(host)

  function ProofFixture() {
    const state = useSyncExternalStore(fixture.subscribe, fixture.state)
    return <>
      <RichTextEditor key={state.epoch} {...fixture.editorProps(state)} />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button type="button" size="sm" onClick={() => void fixture.save()}>Save draft</Button>
        <Button type="button" size="sm" variant="ghost" onClick={fixture.rollback}>Rollback failed draft</Button>
        <Button type="button" size="sm" variant="primary" data-agent-confirm="Send the reply to Morgan"
          onClick={() => void fixture.send()}>Send reply</Button>
      </div>
      <output data-proof-epoch={state.epoch} data-proof-save={state.saveState} data-proof-sent={state.sent} />
    </>
  }

  createRoot(host).render(<ProofFixture />)
  Object.assign(window, { kfRichTextProof: {
    ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
  } })
}
