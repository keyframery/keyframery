<script setup lang="ts">
import { computed, h } from "vue"

import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"

import { detailPath, type DealRow, type MoveDeal } from "../crm-deal-stage"
import { fill } from "../crm-strings"
import type { DealStage } from "../data"
import { count, date, money } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { InlineLink, PersonAvatar } from "../kit"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import DealStageBadge from "./DealStageBadge.vue"
import DealStageMenuItems from "./DealStageMenuItems.vue"

const props = defineProps<{ deals: DealRow[]; stages: DealStage[]; editable: boolean; move: MoveDeal }>()
const readerLanguage = useLanguage()
const t = useT()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const columns = computed<DataTableColumnDef<DealRow>[]>(() => [
    {
      id: "name", header: t("Deal"), accessor: (deal) => `${deal.name} ${deal.company?.name ?? ""}`,
      sortValue: (deal) => deal.name, hideable: false, searchable: true,
      cell: (deal) => (
        h("div", { "class": "flex min-w-0 flex-col items-start" }, [h(InlineLink, { "to": `${detailPath(deal.id)}?view=table`, "class": "text-start break-words whitespace-normal" }, { default: () => deal.name }), h("span", { "class": "text-xs text-muted-foreground @max-[30rem]/data-table:hidden" }, deal.company?.name), h("span", { "class": "hidden @max-[30rem]/data-table:inline-flex" }, h(DealStageBadge, { "stage": props.stages.find((stage) => stage.id === deal.stageId) }))])
      ),
    },
    {
      id: "stage", header: t("Stage"), accessor: (deal) => deal.stageId, hideBelow: "sm",
      sortValue: (deal) => props.stages.findIndex((stage) => stage.id === deal.stageId),
      filter: { options: props.stages.map((stage) => ({ value: stage.id, label: translate(readerLanguage.value, stage.name) })) },
      cell: (deal) => h(DealStageBadge, { "stage": props.stages.find((stage) => stage.id === deal.stageId) }),
    },
    {
      id: "owner", header: t("Owner"), accessor: (deal) => deal.owner?.name ?? "", searchable: true, hideBelow: "lg",
      cell: (deal) => h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": deal.owner }), deal.owner?.name ?? t("Unassigned")]),
    },
    {
      id: "expectedCloseAt", header: t("Expected close"), hideBelow: "md",
      cell: (deal) => h("span", { "class": "whitespace-nowrap tabular-nums text-muted-foreground" }, date(deal.expectedCloseAt, readerLanguage.value)),
    },
    {
      id: "probability", header: t("Probability"), align: "end", hideBelow: "lg",
      cell: (deal) => h("span", { "class": "tabular-nums text-muted-foreground" }, fill(t("{number}%"), { number: count(deal.probability, readerLanguage.value) })),
    },
    {
      id: "value", header: t("Value"), align: "end",
      cell: (deal) => h("span", { "class": "font-medium whitespace-nowrap tabular-nums" }, money(deal.value, readerLanguage.value)),
    },
  ])
const rowActions = computed(() => props.editable ? (deal: DealRow) => h(DealStageMenuItems, { deal, stages: props.stages, move: props.move }) : undefined)
</script>

<template>
  <DataTable :data="deals" :columns="columns" :label="t('Deals')" class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
    :selectable="false" :default-sort="{ id: 'value', direction: 'descending' }" :default-page-size="10" :page-sizes="[10, 20, 50]">
    <DataTableToolbar :search-placeholder="t('Search deals')" />
    <DataTableContent :row-labels="rowLabels" :row-actions="rowActions" :column-labels="columnLabels" :empty-title="t('No deals match')" :empty-description="t('Try another search or clear the stage filter.')" />
    <DataTableFooter />
  </DataTable>
</template>
