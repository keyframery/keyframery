// People and images
// Type @ for the team directory. A local upload simulation lets you retry the first image.
"use client"

import { useRef } from "react"
import { RichTextEditor, type DocumentV1 } from "@/components/ui/rich-text-editor"

const draft: DocumentV1 = {
  version: 1, type: "doc", blocks: [
    { type: "paragraph", content: [{ type: "text", text: "Could someone from Dispatch verify the replacement label?" }] },
  ],
}
const directory = [
  { id: "morgan", label: "Morgan Day", description: "Dispatch", avatarUrl: "/demo/face-1.jpg" },
  { id: "mina", label: "Mina Patel", description: "Support" },
]

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const abort = () => { clearTimeout(timer); reject(signal.reason) }
    const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve() }, ms)
    signal.addEventListener("abort", abort, { once: true })
  })
}

export default function MentionsAndUploads() {
  const failed = useRef(false)
  return <div className="w-full max-w-[630px]">
    <RichTextEditor label="Dispatch handoff" defaultValue={draft}
      imagePolicy={{ base: "https://keyframery.com" }}
      searchMentions={async (query, { signal }) => {
        await wait(130, signal)
        return directory.filter(person => person.label.toLowerCase().includes(query.toLowerCase()))
      }}
      uploadImage={async (_file, { signal, onProgress }) => {
        onProgress(.3)
        await wait(350, signal)
        if (!failed.current) { failed.current = true; throw new Error("The first upload is simulated to fail") }
        onProgress(1)
        return { src: "/demo/coast-3.jpg" }
      }} />
  </div>
}
