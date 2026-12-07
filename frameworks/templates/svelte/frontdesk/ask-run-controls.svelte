<script lang="ts">
  /* The same controls work in the widget, in a modal scope, or for an external WebMCP call. */
  import { Button } from "$lib/components/keyframery/button"

  import { pointer } from "./agent"
  import { useAsk } from "./ask.svelte"
  import { useT } from "./i18n"

  let { includeStop = false, held = false }: { includeStop?: boolean; held?: boolean } = $props()
  const ask = useAsk()
  const t = useT()
</script>

<div class="flex shrink-0 items-center gap-1">
  {#if includeStop && ask.working}<Button type="button" size="sm" variant="ghost" onclick={() => ask.stop()}>{t("Stop")}</Button>{/if}
  <Button
    type="button"
    size="sm"
    variant="ghost"
    onclick={() => held ? pointer.resume() : ask.working ? ask.takeOver() : pointer.takeOver()}
    class="text-muted-foreground hover:text-foreground"
  >
    {held ? t("Let Ask Larkspur continue") : t("Take over")}
  </Button>
</div>
