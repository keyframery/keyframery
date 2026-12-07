<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { DealStage } from "./data"
  import { translate, useT } from "./i18n"

  let { stage }: { stage?: DealStage } = $props()
  const t = useT()
</script>

{#if stage}
  <Badge variant="outline" class="whitespace-nowrap">
    <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full" style:background={stage.color}></span>
    {translate(t.language, stage.name)}
  </Badge>
{:else}
  <span class="text-muted-foreground">{t("Unassigned")}</span>
{/if}
