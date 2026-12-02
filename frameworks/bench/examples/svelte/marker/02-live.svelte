<script lang="ts">
  // A status that finishes
  import { Check, LoaderCircle } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Marker, MarkerContent, MarkerIcon } from "$lib/components/keyframery/marker"

  let pending = $state(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  $effect(() => () => clearTimeout(timer))

  function startExport() {
    pending = true
    clearTimeout(timer)
    timer = setTimeout(() => (pending = false), 2400)
  }
</script>

<div class="flex w-full max-w-[360px] flex-col items-start gap-4">
  <Marker live {pending}>
    {#key pending}
      <MarkerIcon>
        {#if pending}<LoaderCircle class="animate-spin motion-reduce:animate-none" />{:else}<Check />{/if}
      </MarkerIcon>
    {/key}
    <MarkerContent>{pending ? "Exporting 214 invoices" : "Export ready, 214 invoices"}</MarkerContent>
  </Marker>
  <Button size="sm" onclick={startExport}>Export again</Button>
</div>
