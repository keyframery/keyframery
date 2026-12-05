<script lang="ts">
  import { untrack } from "svelte"

  let { text }: { text: string } = $props()
  let last = $state(untrack(() => text))
  $effect.pre(() => { if (text) last = text })
</script>

<span><span>{text || last}</span></span>
