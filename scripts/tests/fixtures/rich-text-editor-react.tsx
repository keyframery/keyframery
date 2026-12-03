import { useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import { Button } from "@ui-sdk/react/button"

import { RichTextEditor } from "@/components/ui/rich-text-editor"
import { createRichTextFixture, editorFixtureProps } from "./rich-text-editor"

export function mountRichTextProof() {
  const fixture = createRichTextFixture()
  const host = document.createElement("main")
  host.className = "mx-auto w-full max-w-[680px] p-4"
  host.dataset.richTextProof = ""
  document.querySelector<HTMLElement>("#root")?.setAttribute("hidden", "")
  document.body.append(host)

  function ProofFixture() {
    const state = useSyncExternalStore(fixture.subscribe, fixture.state)
    return <>
      <RichTextEditor key={state.epoch} {...editorFixtureProps(fixture, state)} />
      <div className="mt-3 flex flex-wrap gap-3">
        <Button onClick={() => void fixture.save()}>Save draft</Button>
        <Button onClick={fixture.rollback}>Rollback failed draft</Button>
        <Button data-agent-confirm="Send the reply to Morgan" onClick={() => void fixture.send()}>Send reply</Button>
      </div>
      <output data-proof-epoch={state.epoch} data-proof-save={state.saveState} data-proof-sent={state.sent} />
    </>
  }

  createRoot(host).render(<ProofFixture />)
  Object.assign(window, { kfRichTextProof: {
    ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
  } })
}
