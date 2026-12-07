<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from "vue"

import { Roll } from "@/components/keyframery/badge"
import { Kanban, KanbanColumn, KanbanColumnCount, KanbanColumnHeader, KanbanColumnTitle, KanbanEmpty, KanbanList, KanbanViewport, type KanbanOptions, type KanbanValue } from "@/components/keyframery/kanban"

import type { DealRow, MoveDeal } from "../crm-deal-stage"
import { counted, fill } from "../crm-strings"
import type { DealStage } from "../data"
import { count, moneyWhole } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import PipelineCard from "./PipelineCard.vue"
import PipelineColumnBody from "./PipelineColumnBody.vue"
import PipelinePicker from "./PipelinePicker.vue"

const props = defineProps<{ deals: DealRow[]; stages: DealStage[]; editable: boolean; move: MoveDeal }>()
const readerLanguage = useLanguage()
const t = useT()
const board = ref<HTMLDivElement>()
let unwatchBoard: (() => void) | undefined
onMounted(() => {
    const element = board.value
    const main = element?.closest("main")
    if (!element || !main) return
    const scroller = main.closest<HTMLElement>("[data-fd-scroll]")
    let frame = 0
    const fit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const body = element.querySelector("[data-slot=kanban-column-body]")
        const viewport = element.querySelector("[data-slot=kanban-viewport]")
        if (!body || !viewport) return
        const box = body.getBoundingClientRect()
        // Everything under the column list: the column and board padding, the page's bottom padding and the shell's margin.
        const below = viewport.getBoundingClientRect().bottom - box.bottom
          + parseFloat(getComputedStyle(main).paddingBottom)
        const top = box.top + (scroller?.scrollTop ?? window.scrollY)
        const bottom = scroller?.getBoundingClientRect().bottom ?? window.innerHeight
        const height = Math.max(288, Math.floor(bottom - top - below))
        element.style.setProperty("--kanban-list-height", `${height}px`)
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(main)
    window.addEventListener("resize", fit)
    unwatchBoard = () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", fit)
    }
  })
onScopeDispose(() => unwatchBoard?.())
const model = computed(() => {
    const columns = Object.fromEntries(props.stages.map((stage) => [stage.id, { id: stage.id, title: translate(readerLanguage.value, stage.name) }]))
    const cards: KanbanValue["cards"] = {}
    const cardOrder: KanbanValue["cardOrder"] = Object.fromEntries(props.stages.map((stage) => [stage.id, []]))
    const stageTotals: Record<string, number> = Object.fromEntries(props.stages.map((stage) => [stage.id, 0]))
    const ordered = [...props.deals].sort((a, b) => a.expectedCloseAt.localeCompare(b.expectedCloseAt))
    for (const deal of ordered) {
      if (!cardOrder[deal.stageId]) continue
      cards[deal.id] = { id: deal.id, title: deal.name }
      cardOrder[deal.stageId].push(deal.id)
      stageTotals[deal.stageId] += deal.value
    }
    return {
      value: { columns, cards, cardOrder, columnOrder: props.stages.map((stage) => stage.id) },
      dealById: new Map(props.deals.map((deal) => [deal.id, deal])),
      stageTotals,
    }
  })
const canApply: KanbanOptions["canApply"] = (command) => command.type === "move-cards" &&
  command.move.from.length === 1 && command.move.from[0].columnId !== command.move.to.columnId
  ? true : t("Deals are ordered by close date within each stage.")
const change: KanbanOptions["onValueChange"] = (_, details) => {
  if (details.command.type !== "move-cards") return
  const { from, to } = details.command.move
  const deal = model.value.dealById.get(from[0].cardId)
  const stage = props.stages.find((row) => row.id === to.columnId)
  if (!deal || !stage || !props.move(deal, stage)) details.cancel()
}
</script>

<template>
  <div ref="board" class="min-w-0 [--kanban-list-height:34rem]">
    <Kanban :label="t('Sales pipeline')"
      :instructions="t('Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.')"
      class="[--kanban-column-width:max(10.75rem,calc((100%_-_3.875rem)/6))] [&_[data-slot=kanban-column-body]]:min-h-[var(--kanban-list-height)]"
      :value="model.value" :read-only="!editable" :allow-column-drag="false" :can-apply="canApply" @value-change="change">
      <PipelinePicker :stages="stages" />
      <KanbanViewport>
        <KanbanColumn v-for="stage in stages" :key="stage.id" :value="stage.id">
          <KanbanColumnHeader :value="stage.id" class="min-h-12 flex-col items-start justify-center gap-1 pb-1 pe-2">
            <div class="flex w-full min-w-0 items-center gap-2">
              <span data-kanban-status-icon="" aria-hidden="true" class="size-1.5 shrink-0 rounded-full" :style="{ background: stage.color }" />
              <KanbanColumnTitle :value="stage.id">
                <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
              </KanbanColumnTitle>
              <KanbanColumnCount :value="stage.id" :aria-label="counted(t, model.value.cardOrder[stage.id].length, '{count} card', '{count} cards')" class="ms-auto" v-slot="{ state }">
                <span class="sr-only">{{ count(state.projected, readerLanguage) }}</span>
                <Roll :text="count(state.projected, readerLanguage)" class="[mask-image:none]" />
              </KanbanColumnCount>
            </div>
            <bdi class="text-xs font-medium tabular-nums text-muted-foreground">{{ moneyWhole(model.stageTotals[stage.id], readerLanguage) }}</bdi>
          </KanbanColumnHeader>
          <PipelineColumnBody :value="stage.id">
            <KanbanList :value="stage.id" :aria-label="fill(t('{stage} cards'), { stage: translate(readerLanguage, stage.name) })">
              <PipelineCard v-for="id in model.value.cardOrder[stage.id]" :key="id" :deal="model.dealById.get(id)!" :stages="stages" :editable="editable" :move="move" />
            </KanbanList>
            <KanbanEmpty v-if="!model.value.cardOrder[stage.id].length">{{ t("No deals in this stage") }}</KanbanEmpty>
          </PipelineColumnBody>
        </KanbanColumn>
      </KanbanViewport>
    </Kanban>
  </div>
</template>
