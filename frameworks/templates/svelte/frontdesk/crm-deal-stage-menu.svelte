<script lang="ts">
  import { MenuItem } from "$lib/components/keyframery/menu"

  import type { MoveDeal } from "./crm-deal-stage.svelte"
  import { fill } from "./crm-strings"
  import type { Deal, DealStage } from "./data"
  import { translate, useT } from "./i18n"

  let { deal, stages, move }: { deal: Deal; stages: DealStage[]; move: MoveDeal } = $props()
  const t = useT()
</script>

{#each stages.filter((stage) => stage.id !== deal.stageId) as stage (stage.id)}
  <MenuItem value={stage.id} destructive={stage.kind === "lost"} onclick={() => move(deal, stage)}>
    {stage.kind === "won" ? t("Mark won") : stage.kind === "lost" ? t("Mark lost") : fill(t("Move to {stage}"), { stage: translate(t.language, stage.name) })}
  </MenuItem>
{/each}
