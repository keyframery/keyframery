// Markdown
// Edit the controlled draft and see the saved Markdown update alongside it.
"use client"

import { useId, useState } from "react"
import { RichTextEditor } from "@/components/ui/rich-text-editor"

const initial = "# Route notes\n\nThe **last collection** leaves through the north gate.\n\n- Pack the manifest\n- Check the keys"

export default function MarkdownExample() {
  const [value, setValue] = useState(initial)
  const outputLabel = useId()
  return (
    <div className="@container w-full max-w-5xl">
      <div className="grid items-start gap-3 @2xl:grid-cols-2">
        <RichTextEditor label="Route notes" format="markdown" value={value} counts="none"
          onValueChange={next => { if (typeof next === "string") setValue(next) }} />
        <div className="min-w-0 rounded-xl bg-muted px-4 py-3">
          <p id={outputLabel} className="mb-2 text-xs font-medium text-muted-foreground">Markdown</p>
          <pre aria-labelledby={outputLabel} className="whitespace-pre-wrap break-words text-xs leading-relaxed">{value}</pre>
        </div>
      </div>
    </div>
  )
}
