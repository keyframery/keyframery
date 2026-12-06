<script setup lang="ts">
import { LayoutGrid, List, Plus } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Button } from "@/components/keyframery/button"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import { useDealStageMove, type DealRow } from "../crm-deal-stage"
import { counted, fill } from "../crm-strings"
import { moneyWhole } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, PageHeader, pageStack } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import DealOutcomeDialog from "./DealOutcomeDialog.vue"
import DealPipeline from "./DealPipeline.vue"
import DealsTable from "./DealsTable.vue"

const readerLanguage = useLanguage()
const { state } = useStore()
const router = useRouter()
const t = useT()
const { move, outcome } = useDealStageMove()
const table = computed(() => router.query.get("view") === "table")
const editable = computed(() => can(state, "crm:write"))
const deals = computed<DealRow[]>(() => {
  const companies = new Map(state.companies.map((row) => [row.id, row]))
  const owners = new Map(state.team.map((row) => [row.id, row]))
  return state.deals.map((deal) => ({ ...deal, company: companies.get(deal.companyId), owner: owners.get(deal.ownerId) }))
})
const open = computed(() => {
  const openStages = new Set(state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
  return deals.value.filter((deal) => openStages.has(deal.stageId))
})
// Keep the currency in a left-to-right isolate in the surrounding sentence.
const pipelineValue = computed(() => "\u2066" + moneyWhole(open.value.reduce((sum, deal) => sum + deal.value, 0), readerLanguage.value) + "\u2069")
</script>

<template>
  <div :class="pageStack">
      <PageHeader :title='t("Deals")'><template #description><bdi>{{ fill(t("{deals} · {amount} in pipeline"), { deals: counted(t, open.length, "{count} open deal", "{count} open deals"), amount: pipelineValue }) }}</bdi></template><template #actions><template v-if='router.canOpen("/wizards/deal")'><Button variant="primary"><template #render="{ props, children }"><a v-bind='mergeProps(props, linkProps(router, "/wizards/deal"))'><component :is="children" /></a></template>
            <Plus v-bind="icon" />{{ t("Create deal") }}
          </Button></template></template></PageHeader>
      <div class="flex min-w-0 flex-col gap-3">
        <SegmentedControl :aria-label='t("Deal view")' :value='table ? "table" : "pipeline"' class="self-start" @value-change='(view) => { if (view) router.setQuery({ view: view === "table" ? "table" : null }, { replace: false }) }'>
          <SegmentedControlItem value="pipeline"><LayoutGrid v-bind="icon" class="size-3.5" />{{ t("Sales pipeline") }}</SegmentedControlItem>
          <SegmentedControlItem value="table"><List v-bind="icon" class="size-3.5" />{{ t("Table") }}</SegmentedControlItem>
        </SegmentedControl>
        <template v-if="table"><DealsTable :deals="deals" :stages="state.dealStages" :editable="editable" :move="move" /></template><template v-else><DealPipeline :deals="deals" :stages="state.dealStages" :editable="editable" :move="move" /></template>
      </div>
      <DealOutcomeDialog v-if="editable && outcome" v-bind="outcome" @close="outcome = null" />
    </div>
</template>
