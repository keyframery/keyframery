// Document
// Use the live outline to jump between sections, then edit the table or add a block with /.
"use client"

import { useEffect, useState } from "react"
import type { Editor } from "@tiptap/core"
import { Button } from "@/components/ui/button"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

const draft = `<h1>December dispatch</h1>
<p>From Monday, evening collections leave through the north gate. Keep the final manifest with the keys at the dispatch desk.</p>
<h2>Collection windows</h2>
<table><thead><tr><th>Route</th><th>Cutoff</th><th>Lead</th></tr></thead><tbody>
<tr><td>North quay</td><td>16:30</td><td>Samira</td></tr>
<tr><td>East station</td><td>18:00</td><td>Morgan</td></tr>
</tbody></table>
<h2>Shift handoff</h2>
<ul data-type="taskList">
<li data-checked="true"><p>Confirm the vehicle number on the manifest.</p></li>
<li data-checked="false"><p>Record any late parcels in the route log.</p></li>
</ul>
<aside data-rte-callout="warning"><p>Leave the gate code with the desk lead during handoff.</p></aside>
<details><summary>If a driver is delayed</summary><div data-type="detailsContent"><p>Move the late parcels to the morning shelf and update the route log.</p></div></details>
<h2>Route export</h2>
<p>Use the collection date when exporting the manifest.</p>
<pre><code class="language-bash">dispatch export --date 2026-12-07</code></pre>`

type Section = { pos: number; label: string }

export default function DocumentExample() {
  const [editor, setEditor] = useState<Editor | null>(null)
  const [sections, setSections] = useState<Section[]>([])

  useEffect(() => {
    if (!editor) return
    const updateOutline = () => {
      const headings: Section[] = []
      editor.state.doc.forEach((node, pos) => {
        if (node.type.name === "heading" && node.attrs.level === 2 && node.textContent) {
          headings.push({ pos, label: node.textContent })
        }
      })
      setSections(headings)
    }
    const startOutline = () => {
      if (editor.isDestroyed) return
      updateOutline()
      editor.on("update", updateOutline)
    }
    const supportsIdle = typeof window.requestIdleCallback === "function"
    const pending = supportsIdle ? window.requestIdleCallback(startOutline, { timeout: 250 }) : window.setTimeout(startOutline, 0)
    return () => {
      if (supportsIdle) window.cancelIdleCallback(pending)
      else window.clearTimeout(pending)
      editor.off("update", updateOutline)
    }
  }, [editor])

  return (
    <div className="@container w-full max-w-5xl">
      <div className="grid min-w-0 items-start gap-4 @3xl:grid-cols-[minmax(0,1fr)_10rem]">
        <RichTextEditor label="Dispatch notes" format="html" defaultValue={draft} onReady={setEditor} />
        {sections.length > 0 && (
          <nav aria-label="On this page" className="order-first min-w-0 @3xl:sticky @3xl:top-6 @3xl:order-none @3xl:self-start @3xl:pt-3">
            <p className="mb-1 text-xs font-medium text-muted-foreground">On this page</p>
            <ul className="flex flex-wrap gap-1 @3xl:grid">
              {sections.map(({ pos, label }) => (
                <li key={pos} className="min-w-0">
                  <Button variant="ghost" size="sm" className="max-w-full justify-start bg-none shadow-none dark:bg-none dark:shadow-none"
                    onClick={() => editor?.commands.focus(pos + 1)}>
                    <span className="truncate">{label}</span>
                  </Button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </div>
  )
}
