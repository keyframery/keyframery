<script lang="ts">
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import { dealPath, type DealRow } from "./crm-deal-paths"
  import type { MoveDeal } from "./crm-deal-stage.svelte"
  import DealStageBadge from "./crm-deal-stage-badge.svelte"
  import DealStageMenu from "./crm-deal-stage-menu.svelte"
  import type { DealStage } from "./data"
  import { count, date, money } from "./format"
  import { fill } from "./crm-strings"
  import { translate, useLanguage, useT } from "./i18n"
  import { InlineLink, PersonAvatar } from "./kit"
  import DataTable from "./table.svelte"

  let { deals, stages, editable, move }: { deals: DealRow[]; stages: DealStage[]; editable: boolean; move: MoveDeal } = $props()
  const language = useLanguage()
  const t = useT()
  const getStage = (id: string) => stages.find((stage) => stage.id === id)
  let columns: DataTableColumnDef<DealRow>[] = $derived([
    {
      id: "name", header: t("Deal"), accessor: (deal) => `${deal.name} ${deal.company?.name ?? ""}`,
      sortValue: (deal) => deal.name, hideable: false, searchable: true, cell: name,
    },
    {
      id: "stage", header: t("Stage"), accessor: "stageId", hideBelow: "sm", cell: stageCell,
      sortValue: (deal) => stages.findIndex((stage) => stage.id === deal.stageId),
      filter: { options: stages.map((stage) => ({ value: stage.id, label: translate(t.language, stage.name) })) },
    },
    { id: "owner", header: t("Owner"), accessor: (deal) => deal.owner?.name ?? "", searchable: true, hideBelow: "lg", cell: owner },
    { id: "expectedCloseAt", header: t("Expected close"), hideBelow: "md", cell: closeDate },
    { id: "probability", header: t("Probability"), align: "end", hideBelow: "lg", cell: probability },
    { id: "value", header: t("Value"), align: "end", cell: value },
  ])
</script>

{#snippet name(deal: DealRow)}
  <div class="flex min-w-0 flex-col items-start">
    <InlineLink to={`${dealPath(deal.id)}?view=table`} class="text-start break-words whitespace-normal">{deal.name}</InlineLink>
    <span class="text-xs text-muted-foreground @max-[30rem]/data-table:hidden">{deal.company?.name}</span>
    <span class="hidden @max-[30rem]/data-table:inline-flex"><DealStageBadge stage={getStage(deal.stageId)} /></span>
  </div>
{/snippet}
{#snippet stageCell(deal: DealRow)}<DealStageBadge stage={getStage(deal.stageId)} />{/snippet}
{#snippet owner(deal: DealRow)}
  <span class="flex items-center gap-2"><PersonAvatar person={deal.owner} />{deal.owner?.name ?? t("Unassigned")}</span>
{/snippet}
{#snippet closeDate(deal: DealRow)}
  <span class="whitespace-nowrap tabular-nums text-muted-foreground">{date(deal.expectedCloseAt, language())}</span>
{/snippet}
{#snippet probability(deal: DealRow)}<span class="tabular-nums text-muted-foreground">{fill(t("{number}%"), { number: count(deal.probability, language()) })}</span>{/snippet}
{#snippet value(deal: DealRow)}
  <span class="font-medium whitespace-nowrap tabular-nums">{money(deal.value, language())}</span>
{/snippet}
{#snippet rowActions(deal: DealRow)}<DealStageMenu {deal} {stages} {move} />{/snippet}

<DataTable data={deals} {columns} label={t("Deals")} selectable={false} rowActions={editable ? rowActions : undefined}
  class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]" defaultSort={{ id: "value", direction: "descending" }}
  searchPlaceholder={t("Search deals")} emptyTitle={t("No deals match")} emptyDescription={t("Try another search or clear the stage filter.")}
  defaultPageSize={10} pageSizes={[10, 20, 50]} />
