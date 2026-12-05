<!-- People and images
Type @ for the team directory. A local upload simulation lets you retry the first image. -->
<script lang="ts">
  import { RichTextEditor, type DocumentV1 } from "$lib/components/keyframery/rich-text-editor"

  const draft: DocumentV1 = {
    version: 1, type: "doc", blocks: [
      { type: "paragraph", content: [{ type: "text", text: "Could someone from Dispatch verify the replacement label?" }] },
    ],
  }
  const directory = [
    { id: "morgan", label: "Morgan Day", description: "Dispatch" },
    { id: "mina", label: "Mina Patel", description: "Support" },
  ]
  const imagePolicy = { base: "https://keyframery.com" }
  let failed = false

  function wait(ms: number, signal: AbortSignal) {
    return new Promise<void>((resolve, reject) => {
      signal.throwIfAborted()
      const abort = () => { clearTimeout(timer); reject(signal.reason) }
      const timer = setTimeout(() => { signal.removeEventListener("abort", abort); resolve() }, ms)
      signal.addEventListener("abort", abort, { once: true })
    })
  }
</script>

<div class="w-full max-w-[630px]">
  <RichTextEditor label="Dispatch handoff" defaultValue={draft} {imagePolicy}
    searchMentions={async (query, { signal }) => {
      await wait(130, signal)
      return directory.filter(person => person.label.toLowerCase().includes(query.toLowerCase()))
    }}
    uploadImage={async (_file, { signal, onProgress }) => {
      onProgress(.3)
      await wait(350, signal)
      if (!failed) { failed = true; throw new Error("The first upload is simulated to fail") }
      onProgress(1)
      return { src: "/demo/coast-3.jpg" }
    }} />
</div>
