<script lang="ts">
  import { LayoutGrid, List, Plus } from "@lucide/svelte"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

  import DealOutcome from "./crm-deal-outcome.svelte"
  import type { DealRow } from "./crm-deal-paths"
  import DealPipeline from "./crm-deal-pipeline.svelte"
  import { useDealStageMove } from "./crm-deal-stage.svelte"
  import DealsTable from "./crm-deals-table.svelte"
  import { counted, fill } from "./crm-strings"
  import { moneyWhole } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  const language = useLanguage()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const stageMove = useDealStageMove()
  let table = $derived(router.query.get("view") === "table")
  let editable = $derived(can(store.state, "crm:write"))
  let stages = $derived(store.state.dealStages)
  let deals: DealRow[] = $derived.by(() => {
    const companies = new Map(store.state.companies.map((row) => [row.id, row]))
    const owners = new Map(store.state.team.map((row) => [row.id, row]))
    return store.state.deals.map((deal) => ({ ...deal, company: companies.get(deal.companyId), owner: owners.get(deal.ownerId) }))
  })
  let open = $derived(deals.filter((deal) => stages.some((stage) => stage.id === deal.stageId && stage.kind === "open")))
  let pipelineValue = $derived(`${String.fromCodePoint(0x2066)}${moneyWhole(open.reduce((sum, deal) => sum + deal.value, 0), language())}${String.fromCodePoint(0x2069)}`)
</script>

<div class={pageStack}>
  <PageHeader title={t("Deals")}>
    {#snippet description()}
      <bdi>{fill(t("{deals} · {amount} in pipeline"), { deals: counted(t, open.length, "{count} open deal", "{count} open deals"), amount: pipelineValue })}</bdi>
    {/snippet}
    {#snippet actions()}
      {#if router.canOpen("/wizards/deal") && router.isReady("/wizards/deal")}
        <LinkButton variant="primary" link={linkProps(router, "/wizards/deal")}><Plus {...icon} />{t("Create deal")}</LinkButton>
      {/if}
    {/snippet}
  </PageHeader>
  <div class="flex min-w-0 flex-col gap-3">
    <SegmentedControl aria-label={t("Deal view")} value={table ? "table" : "pipeline"} class="self-start"
      onValueChange={(view) => { if (view) router.setQuery({ view: view === "table" ? "table" : null }, { replace: false }) }}>
      <SegmentedControlItem value="pipeline"><LayoutGrid {...icon} class="size-3.5" />{t("Pipeline")}</SegmentedControlItem>
      <SegmentedControlItem value="table"><List {...icon} class="size-3.5" />{t("Table")}</SegmentedControlItem>
    </SegmentedControl>
    {#if table}<DealsTable {deals} {stages} {editable} move={stageMove.move} />
    {:else}<DealPipeline {deals} {stages} {editable} move={stageMove.move} />{/if}
  </div>
  {#if stageMove.outcome}<DealOutcome outcome={stageMove.outcome} close={stageMove.close} />{/if}
</div>
