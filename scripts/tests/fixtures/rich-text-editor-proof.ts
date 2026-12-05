import { Extension, type Editor } from "@tiptap/core"

import type { RichTextEditorItem, RichTextEditorOptions } from "../../../src/components/core/rich-text-editor"
import { createRichTextFixture, editorFixtureProps } from "./rich-text-editor"

type ProofOptions = Pick<RichTextEditorOptions,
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

const customItem: RichTextEditorItem = {
  id: "proof-update",
  label: "Proof update",
  icon: "+",
  shortcut: "Mod+Shift+8",
  keywords: ["proof"],
  isDisabled: editor => editor.isActive("codeBlock"),
  isActive: editor => editor.isActive("bold"),
  run: editor => { editor.commands.insertContent("Proof update") },
}

const people: Record<string, { description: string; avatarUrl?: string }> = {
  morgan: { description: "Dispatch", avatarUrl: "/demo/face-1.jpg" },
  mina: { description: "Support" },
}

export function createRichTextProof() {
  const fixture = createRichTextFixture()
  let proofOptions: ProofOptions = {}
  let ready: Editor | undefined
  const onReady = (editor: Editor) => { ready = editor }
  const onRetrySave = () => { void fixture.save() }
  const searchMentions: NonNullable<RichTextEditorOptions["searchMentions"]> = async (query, context) =>
    (await fixture.searchMentions(query, context)).map(person => ({ ...person, ...people[person.id] }))

  return {
    ...fixture,
    configure(options: Parameters<typeof fixture.configure>[0] & ProofOptions = {}) {
      const { toolbar, toolbarSticky, bubbleMenu, features, starterKit, headingLevels, maxLength, labels, locale, customItems, ...draft } = options
      ready = undefined
      proofOptions = { toolbar, toolbarSticky, bubbleMenu, features, starterKit, headingLevels, maxLength, labels, locale, customItems }
      fixture.configure(draft)
    },
    editorProps(state: ReturnType<typeof fixture.state>) {
      const { customItems, ...options } = proofOptions
      const config = editorFixtureProps(fixture, state)
      return {
        ...config, ...options, onReady, searchMentions, onRetrySave,
        ...(customItems ? {
          extensions: [proofExtension],
          toolbar: ["bold", "|", customItem],
          bubbleMenu: ["bold", customItem],
          slashCommands: [...config.slashCommands, customItem],
        } : {}),
      }
    },
    editorInfo() {
      return ready && { isEditable: ready.isEditable, extensions: ready.extensionManager.extensions.map(extension => extension.name) }
    },
    matchesReady(instance: Editor | null | undefined) {
      return !!ready && instance === ready
    },
    runReadyInsert(text: string) {
      return ready?.commands.insertContent(text) ?? false
    },
  }
}
