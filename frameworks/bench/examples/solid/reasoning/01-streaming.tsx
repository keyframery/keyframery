import { createEffect, createSignal } from "solid-js"
import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/components/keyframery/reasoning"

const thinking = `The parcel left **Leeds on Tuesday** and has had no scan since.

- Royal Mail treats 10 working days as lost
- it has been 7, so a resend is quicker than a claim`

const words = thinking.match(/\s*\S+/g) ?? []

export default function ReasoningStreaming() {
  const [at, setAt] = createSignal(0)
  createEffect(() => true, () => {
    const timer = setInterval(() => setAt((n) => (n >= words.length + 40 ? 0 : n + 1)), 90)
    return () => clearInterval(timer)
  })
  return (
    <Reasoning class="max-w-[380px]" streaming={at() < words.length}>
      <ReasoningTrigger />
      <ReasoningContent>{words.slice(0, at()).join("")}</ReasoningContent>
    </Reasoning>
  )
}
