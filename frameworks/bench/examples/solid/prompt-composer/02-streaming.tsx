import { createSignal, onCleanup } from "solid-js"
import { PromptComposer, type PromptComposerStatus } from "@/components/keyframery/prompt-composer"

const models = [
  { value: "fast", label: "Fast", description: "Quick lookups" },
  { value: "thorough", label: "Thorough", description: "Checks every order it names" },
]

export default function PromptComposerStreaming() {
  const [status, setStatus] = createSignal<PromptComposerStatus>("ready")
  let timer: ReturnType<typeof setTimeout> | undefined
  onCleanup(() => clearTimeout(timer))

  return (
    <PromptComposer
      class="max-w-[480px]"
      status={status()}
      models={models}
      onSubmit={() => {
        setStatus("submitted")
        timer = setTimeout(() => {
          setStatus("streaming")
          timer = setTimeout(() => setStatus("ready"), 4000)
        }, 800)
      }}
      onStop={() => {
        clearTimeout(timer)
        setStatus("ready")
      }}
    />
  )
}
