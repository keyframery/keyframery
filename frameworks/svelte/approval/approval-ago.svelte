<script lang="ts">
  let { at }: { at: number } = $props()
  let now = $state(Date.now())
  const seconds = $derived(Math.max(0, Math.round((now - at) / 1000)))
  const text = $derived(seconds < 1 ? "just now" : seconds < 60 ? `${seconds}s ago` : seconds < 3600 ? `${Math.floor(seconds / 60)}m ago` : `${Math.floor(seconds / 3600)}h ago`)

  $effect(() => {
    const timer = setInterval(() => { now = Date.now() }, 1000)
    return () => clearInterval(timer)
  })
</script>

<span data-slot="approval-ago" class="tabular-nums"><span aria-hidden="true">{" · "}</span>{text}</span>
