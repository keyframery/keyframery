<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue"
import { ChevronDown, ListFilter, Play, Plus, Search, X } from "@lucide/vue"
import { createAgent } from "@ui-sdk/vue/agent"

import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogTitle } from "@/components/keyframery/alert-dialog"
import { Button } from "@/components/keyframery/button"
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/keyframery/input-group"
import { KanbanAddTrigger, KanbanBulkActions, KanbanEmpty, KanbanStatus, KanbanViewport, useKanban, useKanbanState, type BoardCommand } from "@/components/keyframery/kanban"
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/keyframery/menu"
import { Toolbar, ToolbarButton } from "@/components/keyframery/toolbar"
import Column from "./Column.vue"
import ColumnPicker from "./ColumnPicker.vue"
import DetailsDialog from "./DetailsDialog.vue"
import Icon from "./Icon.vue"
import InlineEditor from "./InlineEditor.vue"
import LimitDialog from "./LimitDialog.vue"
import MoveDialog from "./MoveDialog.vue"
import { destinationOptions, headerGhost, row, sameFields, writable, type Detail, type Fixture } from "./fixtures"

const props = defineProps<{ fixture: Fixture; label: string; filter: string; counts: boolean; metadata: boolean; covers: boolean; story: boolean; retry?: BoardCommand }>()
const emit = defineEmits<{ filter: [filter: string] }>()
const api = useKanban()
const state = useKanbanState(s => ({
  value: s.value, selected: s.selected, filter: s.visibleCardIds, activeColumn: s.activeColumn, editor: s.editor, saveState: s.saveState,
  editing: writable(s), order: s.columnOrder, mode: s.wipMode, collapsed: s.collapsed, removal: s.removal,
}), sameFields)
const move = ref<string[] | null>(null)
const details = ref<Record<string, Detail>>({})
const detailId = ref("")
const limitId = ref("")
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

const cursor = useTemplateRef<HTMLDivElement>("cursor")
let stopReplay: (() => void) | undefined
onBeforeUnmount(() => stopReplay?.())

function replay(event: MouseEvent) {
  stopReplay?.()
  const root = (event.currentTarget as HTMLElement).closest<HTMLElement>("[data-slot=kanban]")
  const pointer = cursor.value
  if (!root || !pointer || !canReplay.value || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const id = "CHK-171"
  const findCard = () => root.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id=${id}]`)
  const findColumn = (column: string) => root.querySelector<HTMLElement>(`[data-slot=kanban-column][data-column-id=${column}]`)
  const getHandle = () => findCard()?.querySelector<HTMLElement>("[data-slot=kanban-card-handle]")
  const key = (key: string) => api.keyCard(new KeyboardEvent("keydown", { key, cancelable: true }), id)
  const arrow = (direction: number) => (getComputedStyle(root).direction === "rtl" ? -direction : direction) > 0 ? "ArrowRight" : "ArrowLeft"
  const aim = (target: HTMLElement | null | undefined) => {
    if (!target || !target.getClientRects().length) return
    const base = root.getBoundingClientRect()
    const rect = target.getBoundingClientRect()
    pointer.style.setProperty("--story-x", `${rect.left + rect.width / 2 - base.left}px`)
    pointer.style.setProperty("--story-y", `${rect.top + rect.height / 2 - base.top}px`)
    pointer.hidden = false
  }
  let index = 0
  let running = true
  let visible = false
  let pickedUp = false
  let opened = false
  let until = 0
  let delay = 0
  let timer: number | undefined
  const beats: [number, () => void][] = [
    [850, () => {
      if (findCard()?.dataset.columnId !== "progress") api.moveCard(id, "progress", 0)
      api.showColumn("progress")
    }],
    [720, () => aim(getHandle())],
    [470, () => { key(" "); pickedUp = true }],
    [890, () => {
      key(arrow(1))
      key("End")
      aim(findColumn("review")?.querySelector<HTMLElement>("[data-slot=kanban-drop-indicator]") ?? getHandle())
    }],
    [1600, () => {
      key(" ")
      pickedUp = false
      api.showColumn("review")
    }],
    [550, () => aim(findCard()?.querySelector<HTMLElement>("[data-kanban-detail]"))],
    [2650, () => {
      findCard()?.querySelector<HTMLElement>("[data-kanban-detail]")?.click()
      opened = true
      pointer.hidden = true
    }],
    [1000, () => closeDetails()],
    [650, () => aim(getHandle())],
    [500, () => { key(" "); pickedUp = true }],
    [950, () => {
      key(arrow(-1))
      key("Home")
      aim(findColumn("progress")?.querySelector<HTMLElement>("[data-slot=kanban-column-header]") ?? getHandle())
    }],
    [1850, () => { key(" "); pickedUp = false; api.showColumn("progress"); pointer.hidden = true }],
  ]
  const closeDetails = () => {
    if (opened) document.querySelector<HTMLElement>("[data-kanban-play-close]")?.click()
    opened = false
  }
  // A person reaching for the board takes over from the tour: a real pointer move stops it.
  const stop = () => {
    if (!running) return
    running = false
    window.clearTimeout(timer)
    observer.disconnect()
    pointer.hidden = true
    if (pickedUp) key("Escape")
    root.removeEventListener("pointermove", interrupt)
    document.removeEventListener("pointerdown", interrupt, true)
    document.removeEventListener("keydown", interrupt, true)
    document.removeEventListener("focusin", interrupt, true)
  }
  const interrupt = (event: Event) => {
    if (event.isTrusted && event.type === "pointermove") closeDetails()
    const target = event.target
    if (event.isTrusted && (event.type !== "focusin" || (target instanceof Element && !root.contains(target) && !target.closest("[data-kanban-details]")))) stop()
  }
  const step = () => {
    timer = undefined
    if (!running || !visible) return
    const beat = beats[index++]
    if (!beat) { stop(); return }
    const [hold, act] = beat
    act()
    schedule(hold)
  }
  const schedule = (wait: number) => {
    window.clearTimeout(timer)
    delay = wait
    if (!visible || !running) return
    until = performance.now() + wait
    timer = window.setTimeout(step, wait)
  }
  const observer = new IntersectionObserver(([entry]) => {
    const next = entry.isIntersecting && entry.intersectionRatio >= 0.55
    if (visible === next) return
    visible = next
    if (!visible) {
      if (timer !== undefined) delay = Math.max(0, until - performance.now())
      window.clearTimeout(timer)
      timer = undefined
      pointer.hidden = true
    } else schedule(delay)
  }, { threshold: [0, 0.55] })
  observer.observe(root)
  root.addEventListener("pointermove", interrupt)
  document.addEventListener("pointerdown", interrupt, true)
  document.addEventListener("keydown", interrupt, true)
  document.addEventListener("focusin", interrupt, true)
  stopReplay = stop
}

const canReplay = useKanbanState(s => s.allowCardDrag && !s.readOnly && !s.visibleCardIds && (s.value.columns.progress?.wipLimit ?? 3) >= 3)

async function run(action: string, args: unknown[]) {
  const result = await agent?.act({ steps: [{ ref: "Order fulfilment", action, args }] })
  agentMessage.value = result?.error?.message ?? ""
}

const value = computed(() => state.value.value)
const order = computed(() => value.value.columnOrder)
const expanded = computed(() => order.value.includes(state.value.activeColumn) ? state.value.activeColumn : order.value[0])
const count = computed(() => Object.keys(value.value.cards).length)
const removing = computed(() => state.value.removal?.id ?? "")
const removedTitle = computed(() => (state.value.removal?.kind === "column" ? value.value.columns[removing.value]?.title : value.value.cards[removing.value]?.title) ?? removing.value)
const addingColumn = computed(() => state.value.editor?.kind === "column" && !state.value.editor.columnId)
const destinations = computed(() => destinationOptions(value.value, state.value.selected, state.value.mode))

function newCard(event: MouseEvent) {
  const column = expanded.value
  if (!column) {
    api.edit("column")
    return
  }
  if (state.value.collapsed.includes(column)) api.setCollapsed(column, false, event)
  api.edit("card", column, undefined, "top")
}

/* Jumps to any of the 5,000 orders: the column scrolls it into view and focuses it, and the card
   flashes once so the eye lands on it. */
const missing = ref("")
function focusCard(event: SubmitEvent) {
  const form = event.currentTarget as HTMLFormElement
  const raw = String(new FormData(form).get("card") ?? "").trim().toUpperCase()
  const id = /^\d+$/.test(raw) ? `ORD-${raw}` : raw
  if (!value.value.cards[id]) { missing.value = raw; return }
  missing.value = ""
  api.focusCard(id)
  const root = form.closest("[data-slot=kanban]")
  let tries = 0
  const flash = () => {
    const card = root?.querySelector<HTMLElement>(`[data-slot=kanban-card][data-card-id="${id}"]`)
    if (!card) { if (++tries < 20) requestAnimationFrame(flash); return }
    card.removeAttribute("data-kanban-found")
    void card.offsetWidth
    card.setAttribute("data-kanban-found", "")
    card.addEventListener("animationend", () => card.removeAttribute("data-kanban-found"), { once: true })
  }
  requestAnimationFrame(flash)
}

function retryMove(event: MouseEvent) {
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
  <header data-kanban-board-header="true" class="flex flex-wrap items-end justify-between gap-3 pb-1 @max-[420px]:pe-10">
    <div class="min-w-0">
      <p data-kanban-eyebrow="true">{{ fixture === "large" ? "Fulfilment queue · 5,000 orders" : fixture === "fulfilment" ? "Warehouse · Dec 4" : "Sprint 24 · Dec 1–12" }}</p>
      <h2 class="font-semibold tracking-tight">{{ label }}</h2>
    </div>
    <div :class="row">
      <Button v-if="story" data-kanban-replay="true" size="icon-sm" variant="ghost" :class="headerGhost" aria-label="Replay" @click="replay"><Icon :glyph="Play" /></Button>
      <Menu v-if="fixture !== 'large' && fixture !== 'fulfilment'" presentation="popover">
        <MenuTrigger :aria-label="filter ? `Filter, ${filter} active` : 'Filter'">
          <template #render="{ props: trigger }">
            <Button v-bind="trigger" variant="ghost" size="sm" :class="`${headerGhost} @max-[399px]:px-1.75`">
              <Icon :glyph="ListFilter" /><span class="hidden @min-[400px]:inline">Filter</span>
              <span v-if="filter" class="rounded-full bg-muted px-1.5 text-xs tabular-nums">1</span>
            </Button>
          </template>
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem v-for="option in ['', 'Payments', 'Delivery', 'Receipts']" :key="option" :value="option || 'all'" @select="emit('filter', option)">{{ option || "All cards" }}</MenuItem>
        </MenuContent>
      </Menu>
      <form v-if="fixture === 'large'" data-kanban-find class="flex items-center gap-2" @submit.prevent="focusCard">
        <InputGroup :data-invalid="missing ? '' : undefined" class="w-44">
          <InputGroupAddon><Icon :glyph="Search" /></InputGroupAddon>
          <InputGroupInput name="card" aria-label="Go to order" :aria-invalid="missing ? true : undefined" placeholder="Go to ORD-1499"
            autocomplete="off" :spellcheck="false" @input="missing = ''" />
        </InputGroup>
        <span role="status" class="sr-only">{{ missing ? `No order ${missing}` : "" }}</span>
      </form>
      <Button v-if="state.editing" variant="primary" size="sm" @click="newCard"><Icon :glyph="Plus" />{{ expanded ? "New card" : "New column" }}</Button>
    </div>
  </header>
  <div v-if="state.filter" class="flex items-center gap-2 text-xs text-muted-foreground">
    {{ state.filter.length }} of {{ count }} cards<Button variant="ghost" size="sm" @click="emit('filter', '')">Clear filters to reorder</Button>
  </div>
  <div v-if="fixture === 'fulfilment'" class="flex flex-wrap items-center gap-2">
    <Button size="sm" :disabled="!value.cards['ORD-1042'] || value.cardOrder.shipped?.includes('ORD-1042')" @click="run('moveCard', ['ORD-1042', 'shipped'])">Ship ORD-1042</Button>
    <Button size="sm" :disabled="!value.columns.packing" @click="run('addCard', ['packing', 'Replace torn carton'])">Add packing task</Button>
    <Button size="sm" :disabled="!value.cards['ORD-1042']" @click="run('requestRemoveCard', ['ORD-1042'])">Request removal</Button>
    <p v-if="agentMessage" role="status" class="w-full text-xs text-destructive">{{ agentMessage }}</p>
  </div>
  <ColumnPicker :counts="counts" />
  <KanbanViewport>
    <template v-for="id in state.order.length ? state.order : order" :key="id">
      <Column v-if="value.columns[id]" :id="id" :counts="counts" :metadata="metadata" :covers="covers" :details="details"
        @details="detailId = $event" @move="move = $event" @limit="limitId = $event" />
    </template>
    <KanbanEmpty v-if="!order.length">No columns yet</KanbanEmpty>
    <div v-if="state.editing" data-kanban-add-column="true" :data-editing="addingColumn ? '' : undefined">
      <InlineEditor v-if="addingColumn" />
      <KanbanAddTrigger v-else kind="column"><Icon :glyph="Plus" /><span data-kanban-new-column-label="true" aria-hidden="true">Add column</span></KanbanAddTrigger>
    </div>
  </KanbanViewport>
  <KanbanBulkActions v-if="state.selected.length">
    <Toolbar class="pointer-events-auto min-h-9 rounded-full px-1" aria-label="Selection actions">
      <span class="px-2 text-xs font-medium whitespace-nowrap">{{ state.selected.length }} selected</span>
      <Menu>
        <MenuTrigger :disabled="!state.editing">
          <template #render="{ props: trigger }">
            <ToolbarButton v-bind="trigger" class="rounded-full">Move to <Icon :glyph="ChevronDown" /></ToolbarButton>
          </template>
        </MenuTrigger>
        <MenuContent align="center" side="top" class="min-w-44">
          <MenuItem v-for="option in destinations" :key="option.id" :value="option.id"
            :disabled="option.disabled || Boolean(state.filter) && state.selected.some(id => value.cardOrder[option.id].includes(id))"
            @select="(event: Event) => api.moveCards(state.selected, option.id, undefined, event)">{{ option.title }}</MenuItem>
        </MenuContent>
      </Menu>
      <ToolbarButton class="rounded-full" aria-label="Clear selection" @click="api.clearSelection($event)"><Icon :glyph="X" /></ToolbarButton>
    </Toolbar>
  </KanbanBulkActions>
  <KanbanStatus v-if="state.saveState.status !== 'idle'" data-kanban-save="true">
    {{ state.saveState.status === "rejected" ? state.saveState.message : state.saveState.status === "saving" ? "Saving…" : "Saved" }}
    <Button v-if="state.saveState.status === 'rejected'" size="sm" variant="ghost" @click="retryMove">Retry</Button>
  </KanbanStatus>
  <LimitDialog v-if="limitId" :key="limitId" :id="limitId" @close="limitId = ''" />
  <MoveDialog v-if="move" :ids="move" @close="move = null" />
  <DetailsDialog v-if="detailId && value.cards[detailId]" :key="detailId" :id="detailId" :detail="details[detailId]" @save="saveDetails" @close="detailId = ''" />
  <AlertDialog :open="Boolean(state.removal)" @open-change="open => { if (!open) api.closeRemoval() }">
    <AlertDialogContent>
      <AlertDialogTitle>Remove {{ state.removal?.kind === "column" ? removedTitle : removing }}?</AlertDialogTitle>
      <AlertDialogDescription>{{ removedTitle }} will be removed from this board.</AlertDialogDescription>
      <AlertDialogFooter>
        <AlertDialogClose>Cancel</AlertDialogClose>
        <Button variant="destructive" :aria-label="`Confirm remove ${removing}`" :data-agent-confirm="`Removes ${removing} from the board`" @click="api.confirmRemoval($event)">Remove {{ state.removal?.kind ?? "card" }}</Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
  <div v-if="story" ref="cursor" hidden aria-hidden="true" class="pointer-events-none absolute left-0 top-0 z-10 translate-x-(--story-x) translate-y-(--story-y) transition-transform duration-[calc(500ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none">
    <svg width="20" height="24" viewBox="0 0 20 24" class="fill-foreground stroke-background drop-shadow-sm" stroke-width="1.5">
      <path d="M3 2v17l4.7-4.9 3.5 7.3 3-1.5-3.6-7.1 6.7-1.2z" />
    </svg>
  </div>
</template>
