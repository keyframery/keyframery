<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue"
import { ArrowLeft, ArrowRight, ListFilter, Plus, X } from "@lucide/vue"
import { createAgent } from "@ui-sdk/vue/agent"

import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { Input } from "@/components/keyframery/input"
import { KanbanAddTrigger, KanbanBulkActions, KanbanColumnPicker, KanbanEmpty, KanbanStatus, KanbanViewport, useKanban, useKanbanState, type BoardCommand } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { Toolbar, ToolbarButton } from "@/components/keyframery/toolbar"
import Choice from "./Choice.vue"
import Column from "./Column.vue"
import DetailsDialog from "./DetailsDialog.vue"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import MoveDialog from "./MoveDialog.vue"
import { type Detail, type Fixture, row, smallKey } from "./fixtures"

const props = defineProps<{ fixture: Fixture; label: string; filter: string; covers: boolean; retry?: BoardCommand }>()
const emit = defineEmits<{ filter: [filter: string] }>()
const api = useKanban()
const state = useKanbanState()
const move = ref<string[] | null>(null)
const details = ref<Record<string, Detail>>({})
const detailId = ref("")
const agentMessage = ref("")
let agent: ReturnType<typeof createAgent> | undefined
onMounted(() => {
  if (!import.meta.env.DEV && props.fixture !== "fulfilment") return
  agent = createAgent()
  if (import.meta.env.DEV) Object.assign(window, {
    kfKanban: { agent, approvedAgent: createAgent({ allow: () => true }), deniedAgent: createAgent({ allow: step => !step.confirm }) },
  })
})
onBeforeUnmount(() => {
  if (import.meta.env.DEV) delete (window as Window & { kfKanban?: unknown }).kfKanban
})
async function run(action: string, args: unknown[]) {
  const result = await agent?.act({ steps: [{ ref: "Order fulfilment", action, args }] })
  agentMessage.value = result?.error?.message ?? ""
}
const value = computed(() => state.value.value)
const order = computed(() => value.value.columnOrder)
const picker = computed(() => Math.max(0, order.value.indexOf(state.value.activeColumn)))
const writable = computed(() => !state.value.readOnly && !state.value.disabled && state.value.saveState.status !== "saving")
const count = computed(() => Object.keys(value.value.cards).length)
const removal = computed(() => state.value.removal)
const removing = computed(() => removal.value?.id ?? "")
const removedTitle = computed(() => (removal.value?.kind === "column" ? value.value.columns[removing.value]?.title : value.value.cards[removing.value]?.title) ?? removing.value)
const goToCard = ref("")
const statusText = computed(() => {
  const { message, saveState } = state.value
  if (saveState.status === "saving") return "Saving…"
  if (saveState.status === "saved") return "Saved"
  if (saveState.status === "rejected") return saveState.message
  return message
})

function retryMove(event: Event) {
  if (props.retry?.type !== "move-cards") return
  const { cardIds, to } = props.retry.move
  api.moveCards(cardIds, to.columnId, to.index, event)
}

function saveDetails(detail: Detail) {
  details.value[detailId.value] = detail
  detailId.value = ""
}
</script>

<template>
  <header class="flex flex-wrap items-center justify-between gap-3 pb-2">
    <div class="min-w-0">
      <h2 class="text-xl font-semibold tracking-tight @min-[620px]:text-2xl">{{ label }}</h2>
      <p class="text-xs text-muted-foreground">{{ fixture === "large" ? "5,000 shipment checks" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12" }}</p>
    </div>
    <div :class="row">
      <Menu v-if="fixture !== 'large' && fixture !== 'fulfilment'">
        <MenuTrigger aria-label="Filter"><Icon :glyph="ListFilter" /><span class="hidden @min-[400px]:inline">{{ filter || "Filter" }}</span></MenuTrigger>
        <MenuContent align="end">
          <MenuItem v-for="option in ['', 'Payments', 'Delivery', 'Receipts']" :key="option" :value="option || 'all'" @select="emit('filter', option)">{{ option || "All cards" }}</MenuItem>
        </MenuContent>
      </Menu>
      <Button v-if="writable && order[picker]" variant="primary" size="sm" @click="api.edit('card', order[picker])"><Icon :glyph="Plus" />New card</Button>
    </div>
  </header>
  <div v-if="state.visibleCardIds" class="flex items-center gap-2 text-xs text-muted-foreground">
    {{ state.visibleCardIds.length }} of {{ count }} cards
    <Button variant="ghost" size="sm" @click="emit('filter', '')">Clear filters to reorder</Button>
  </div>
  <form v-if="fixture === 'large'" :class="row" @submit.prevent="api.focusCard(goToCard.trim())">
    <Input name="card" aria-label="Card ID" placeholder="ORD-1042" class="w-36" :value="goToCard" @input="goToCard = ($event.target as HTMLInputElement).value" />
    <Button type="submit" size="sm">Go to card</Button>
  </form>
  <div v-if="fixture === 'fulfilment'" class="flex flex-wrap items-center gap-2">
    <Button size="sm" :disabled="!value.cards['ORD-1042'] || value.cardOrder.shipped?.includes('ORD-1042')" @click="run('moveCard', ['ORD-1042', 'shipped'])">Ship ORD-1042</Button>
    <Button size="sm" :disabled="!value.columns.packing" @click="run('addCard', ['packing', 'Replace torn carton'])">Add packing task</Button>
    <Button size="sm" :disabled="!value.cards['ORD-1042']" @click="run('requestRemoveCard', ['ORD-1042'])">Request removal</Button>
    <p v-if="agentMessage" role="status" class="w-full text-xs text-destructive">{{ agentMessage }}</p>
  </div>
  <KanbanColumnPicker v-if="order.length" aria-label="Board columns">
    <Choice name="Column" :value="order[picker]" :items="order.map(id => value.columns[id])" @change="api.showColumn" />
    <span dir="ltr" class="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{{ picker + 1 }} / {{ order.length }}</span>
    <Button variant="ghost" :class="smallKey" aria-label="Previous column" :disabled="picker === 0" @click="api.showColumn(order[picker - 1])"><span class="rtl:rotate-180"><Icon :glyph="ArrowLeft" /></span></Button>
    <Button variant="ghost" :class="smallKey" aria-label="Next column" :disabled="picker === order.length - 1" @click="api.showColumn(order[picker + 1])"><span class="rtl:rotate-180"><Icon :glyph="ArrowRight" /></span></Button>
  </KanbanColumnPicker>
  <KanbanBulkActions v-if="state.selected.some(id => value.cards[id])">
    <Toolbar class="w-full shadow-none" aria-label="Selection actions">
      <span class="me-auto px-2 text-sm font-medium">{{ state.selected.length }} selected</span>
      <ToolbarButton :disabled="!writable" @click="move = state.selected">Move to</ToolbarButton>
      <ToolbarButton aria-label="Clear selection" @click="api.clearSelection($event)"><Icon :glyph="X" /></ToolbarButton>
    </Toolbar>
  </KanbanBulkActions>
  <KanbanViewport>
    <template v-for="id in state.columnOrder.length ? state.columnOrder : order" :key="id">
      <Column v-if="value.columns[id]" :id="id" :covers="covers" :details="details" @details="detailId = $event" @move="move = $event" />
    </template>
    <KanbanEmpty v-if="!order.length">No columns yet</KanbanEmpty>
  </KanbanViewport>
  <footer class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
    <span>{{ count }} {{ count === 1 ? "card" : "cards" }} across {{ order.length }} {{ order.length === 1 ? "column" : "columns" }}</span>
    <KanbanAddTrigger v-if="writable" kind="column"><Icon :glyph="Plus" />Add column</KanbanAddTrigger>
  </footer>
  <InlineEditor v-if="state.editor?.kind === 'column' && !state.editor.columnId" />
  <KanbanStatus>
    <template v-if="statusText" #default>{{ statusText }}<Button v-if="state.saveState.status === 'rejected'" size="sm" variant="ghost" @click="retryMove($event)">Retry</Button></template>
  </KanbanStatus>
  <MoveDialog v-if="move" :ids="move" @close="move = null" />
  <DetailsDialog v-if="detailId && value.cards[detailId]" :key="detailId" :id="detailId" :detail="details[detailId]" @save="saveDetails" @close="detailId = ''" />
  <AlertDialog :open="Boolean(removal)" @open-change="open => { if (!open) api.closeRemoval() }">
    <AlertDialogContent>
      <AlertDialogTitle>Remove {{ removal?.kind === "column" ? removedTitle : removing }}?</AlertDialogTitle>
      <AlertDialogDescription>{{ removedTitle }} will be removed from this board.</AlertDialogDescription>
      <AlertDialogFooter>
        <AlertDialogClose>Cancel</AlertDialogClose>
        <Button variant="destructive" :aria-label="`Confirm remove ${removing}`" :data-agent-confirm="`Removes ${removing} from the board`" @click="api.confirmRemoval($event)">Remove {{ removal?.kind ?? "card" }}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>
