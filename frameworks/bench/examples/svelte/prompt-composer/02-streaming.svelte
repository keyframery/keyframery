<script lang="ts">
  // Send and Stop
  import { onDestroy } from "svelte"
  import { PromptComposer, type PromptComposerStatus } from "$lib/components/keyframery/prompt-composer"

  const models = [
    { value: "fast", label: "Fast", description: "Quick lookups" },
    { value: "thorough", label: "Thorough", description: "Checks every order it names" },
  ]

  let status = $state<PromptComposerStatus>("ready")
  let timer: ReturnType<typeof setTimeout>
  onDestroy(() => clearTimeout(timer))

  function onSubmit() {
    status = "submitted"
    timer = setTimeout(() => {
      status = "streaming"
      timer = setTimeout(() => { status = "ready" }, 4000)
    }, 800)
  }

  function onStop() {
    clearTimeout(timer)
    status = "ready"
  }
</script>

<PromptComposer class="max-w-[480px]" {status} {models} {onSubmit} {onStop} />
