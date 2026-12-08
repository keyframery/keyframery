import { getExtensionField, type Editor, type NodeConfig } from "@tiptap/core"
import { Table, type TableOptions } from "@tiptap/extension-table/table"
import { keymap } from "@tiptap/pm/keymap"
import { tableCommands } from "$lib/components/keyframery/core/rich-text-editor-extensions-core"
import { nodeContext, nodeViewFor } from "$lib/components/keyframery/core/rich-text-editor-node-view-core"

export function activateTables(editor: Editor, options: Partial<TableOptions>) {
  const table = Table.configure(options)
  const context = nodeContext(editor, table)
  const commands = getExtensionField<NodeConfig["addCommands"]>(table, "addCommands", context)?.() ?? {}
  tableCommands.set(editor, commands)
  if (editor.isDestroyed) return
  const plugins = getExtensionField<NodeConfig["addProseMirrorPlugins"]>(table, "addProseMirrorPlugins", context)?.() ?? []
  const keys = getExtensionField<NodeConfig["addKeyboardShortcuts"]>(table, "addKeyboardShortcuts", context)?.() ?? {}
  delete keys.Tab
  delete keys["Shift-Tab"]
  const nodeView = nodeViewFor(editor, table)
  if (nodeView) editor.view.setProps({ nodeViews: { ...editor.view.props.nodeViews, table: nodeView } })
  editor.registerPlugin(keymap(Object.fromEntries(Object.entries(keys).map(([key, press]) => [key, () => press({ editor })]))),
    (keyboard, current) => [...current, keyboard, ...plugins])
}
