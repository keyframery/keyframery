<script lang="ts">
  import { Ellipsis } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"

  import { candidateStages, type Candidate } from "./data"
  import { type MoveCandidate, stageName } from "./hiring-kit"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { fill } from "./team-strings"

  let { candidate, move, small }: { candidate: Candidate; move: MoveCandidate; small?: boolean } = $props()
  const t = useT()
</script>

<Menu>
  <MenuTrigger aria-label={fill(t("Stage actions for {name}"), { name: candidate.name })}>
    {#snippet render({ props })}
      <Button {...props} variant="ghost" size={small ? "icon-sm" : "icon"} class={small ? "-me-1 shrink-0" : undefined}><Ellipsis {...icon} /></Button>
    {/snippet}
  </MenuTrigger>
  <MenuContent align={small ? undefined : "end"}>
    {#each candidateStages.filter((stage) => stage.id !== candidate.stage) as stage (stage.id)}
      <MenuItem value={stage.id} destructive={stage.id === "rejected"} onclick={() => move(candidate, stage.id)}>
        {stage.id === "rejected" ? t("Reject") : fill(t("Move to {stage}"), { stage: t(stageName(stage.id)) })}
      </MenuItem>
    {/each}
  </MenuContent>
</Menu>
