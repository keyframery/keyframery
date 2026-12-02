<script lang="ts">
// While it thinks
// Set `streaming` while the model thinks: the trigger reads "Thinking…" with a light passing through it, and the thinking opens on its own. When `streaming` ends it closes and reads "Thought for 6s", timed for you unless you pass `duration`. A reader who toggles it keeps their choice.

import { Reasoning, ReasoningContent, ReasoningTrigger } from "$lib/components/keyframery/reasoning"
import { untrack } from "svelte"

const thinking = `The parcel left **Leeds on Tuesday** and has had no scan since.

- Royal Mail treats 10 working days as lost
- it has been 7, so a resend is quicker than a claim`

const words = thinking.match(/\s*\S+/g) ?? []

let at = $state(0)

function setAt(next: typeof at | ((previous: typeof at) => typeof at)) {
  at = typeof next === "function" ? next(at) : next
}

$effect(() => untrack(() => {
    const timer = setInterval(() => setAt((n) => (n >= words.length + 40 ? 0 : n + 1)), 90)
    return () => clearInterval(timer)
  }))
</script>

<Reasoning class="max-w-[380px]" streaming={at < words.length}>
  <ReasoningTrigger />
  <ReasoningContent text={words.slice(0, at).join("")} />
</Reasoning>
