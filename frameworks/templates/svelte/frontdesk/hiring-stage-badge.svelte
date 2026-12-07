<script lang="ts">
  import { Badge } from "$lib/components/keyframery/badge"

  import type { CandidateStage } from "./data"
  import { stageColor, stageName } from "./hiring-kit"
  import { useT } from "./i18n"

  let { stage }: { stage: CandidateStage } = $props()
  const t = useT()
</script>

<Badge variant="outline" class="whitespace-nowrap">
  <span aria-hidden="true" class="size-1.5 shrink-0 rounded-full" style:background={stageColor[stage]}></span>
  {t(stageName(stage))}
</Badge>
