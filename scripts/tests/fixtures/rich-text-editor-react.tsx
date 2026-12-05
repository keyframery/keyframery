import { useSyncExternalStore } from "react"
import { createRoot } from "react-dom/client"
import { createAgent } from "@ui-sdk/react/agent"
import { Extension, type Editor } from "@tiptap/core"

import { Button } from "@/components/ui/button"
import { RichTextEditor, type RichTextEditorProps } from "@/components/ui/rich-text-editor"
import { createRichTextFixture, editorFixtureProps } from "./rich-text-editor"

type ProofOptions = Pick<RichTextEditorProps,
  "toolbar" | "toolbarSticky" | "bubbleMenu" | "features" | "starterKit" | "headingLevels" | "maxLength" | "labels" | "locale"
> & {
  customItems?: boolean
}

const proofExtension = Extension.create({
  name: "proofExtension",
  addKeyboardShortcuts() {
    return { "Mod-Shift-9": () => this.editor.commands.insertContent("Extension shortcut") }
  },
})
const customItem = {
  id: "proof-update",
  label: "Proof update",
  icon: "+",
  shortcut: "Mod+Shift+8",
  keywords: ["proof"],
  isDisabled: (editor: Editor) => editor.isActive("codeBlock"),
  isActive: (editor: Editor) => editor.isActive("bold"),
  run: (editor: Editor) => { editor.commands.insertContent("Proof update") },
}

const examples = {
  document: () => import("@/examples/rich-text-editor/01-document"),
  comment: () => import("@/examples/rich-text-editor/02-comment-composer"),
}
const people: Record<string, { description: string; avatarUrl?: string }> = {
  morgan: { description: "Dispatch", avatarUrl: "/demo/face-1.jpg" },
  mina: { description: "Support" },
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
  const fixture = createRichTextFixture()
  let v2: ProofOptions = {}
  let ready: Editor | undefined
  const onReady = (editor: Editor) => { ready = editor }
  const searchMentions: NonNullable<RichTextEditorProps["searchMentions"]> = async (query, context) =>
    (await fixture.searchMentions(query, context)).map(person => ({ ...person, ...people[person.id] }))
  const host = document.createElement("main")
  host.className = "mx-auto w-full max-w-4xl p-4"
  host.dataset.richTextProof = ""
  document.querySelector<HTMLElement>("#root")?.setAttribute("hidden", "")
  document.body.append(host)

  function ProofFixture() {
    const state = useSyncExternalStore(fixture.subscribe, fixture.state)
    const { customItems, ...options } = v2
    const config = editorFixtureProps(fixture, state)
    return <>
      <RichTextEditor key={state.epoch} {...config} {...options}
        onReady={onReady}
        searchMentions={searchMentions}
        onRetrySave={() => void fixture.save()}
        {...(customItems ? {
          extensions: [proofExtension],
          toolbar: ["bold", "|", customItem],
          bubbleMenu: ["bold", customItem],
          slashCommands: [...config.slashCommands, customItem],
        } : {})}
      />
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
  const proof = {
    ...fixture, agent: createAgent(), approvedAgent: createAgent({ allow: () => true }),
    configure(options: Parameters<typeof fixture.configure>[0] & ProofOptions = {}) {
      const { toolbar, toolbarSticky, bubbleMenu, features, starterKit, headingLevels, maxLength, labels, locale, customItems, ...draft } = options
      ready = undefined
      v2 = { toolbar, toolbarSticky, bubbleMenu, features, starterKit, headingLevels, maxLength, labels, locale, customItems }
      fixture.configure(draft)
    },
    editorInfo() {
      return ready && { isEditable: ready.isEditable, extensions: ready.extensionManager.extensions.map(ext => ext.name) }
    },
    runReadyInsert(text: string) { return ready?.commands.insertContent(text) ?? false },
  }
  Object.assign(window, { kfRichTextProof: proof })
}
