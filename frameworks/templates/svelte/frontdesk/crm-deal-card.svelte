<script lang="ts">
  import { Ellipsis, GripVertical } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle } from "$lib/components/keyframery/kanban"
  import { Menu, MenuContent, MenuTrigger } from "$lib/components/keyframery/menu"

  import { dealPath, type DealRow } from "./crm-deal-paths"
  import type { MoveDeal } from "./crm-deal-stage.svelte"
  import DealStageMenu from "./crm-deal-stage-menu.svelte"
  import { fill } from "./crm-strings"
  import type { DealStage } from "./data"
  import { day, moneyWhole } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PersonAvatar } from "./kit"

  let { deal, stages, editable, move }: { deal: DealRow; stages: DealStage[]; editable: boolean; move: MoveDeal } = $props()
  const language = useLanguage()
  const t = useT()
</script>

<KanbanCard value={deal.id} class="gap-1.5">
  <div class="flex min-w-0 items-start gap-1">
    <KanbanCardTitle value={deal.id} class="flex-1">
      <InlineLink to={dealPath(deal.id)} class="text-start whitespace-normal">{deal.name}</InlineLink>
    </KanbanCardTitle>
    {#if editable}
      <KanbanCardHandle value={deal.id} aria-label={fill(t("Move {name}"), { name: deal.name })} class="-mt-0.5 -me-1 shrink-0"><GripVertical {...icon} class="size-3.5" /></KanbanCardHandle>
    {/if}
  </div>
  {#if deal.company && !deal.name.startsWith(`${deal.company.name.split(" ")[0]} · `)}
    <KanbanCardMeta value={deal.id} class="-mt-0.5 truncate">{deal.company.name}</KanbanCardMeta>
  {/if}
  <div class="flex items-center justify-between gap-1.5">
    <div class="min-w-0">
      <div class="text-[13px] font-semibold tabular-nums"><bdi>{moneyWhole(deal.value, language())}</bdi></div>
      <div class="text-xs tabular-nums text-muted-foreground"><bdi>{day(deal.expectedCloseAt, language())}</bdi></div>
    </div>
    <div class="flex shrink-0 items-center gap-1">
      {#if deal.owner}<span title={deal.owner.name}><PersonAvatar person={deal.owner} /></span>{/if}
      {#if editable}
        <Menu>
          <MenuTrigger aria-label={fill(t("Stage actions for {deal}"), { deal: deal.name })}>
            {#snippet render({ props })}
              <Button {...props} variant="ghost" size="icon-sm" class="-me-1 bg-none shadow-none hover:bg-muted"><Ellipsis {...icon} /></Button>
            {/snippet}
          </MenuTrigger>
          <MenuContent><DealStageMenu {deal} {stages} {move} /></MenuContent>
        </Menu>
      {/if}
    </div>
  </div>
</KanbanCard>
