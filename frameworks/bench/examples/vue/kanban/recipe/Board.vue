<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, type CSSProperties } from "vue"

import { Kanban, type BoardCommand, type KanbanChangeDetails, type KanbanOptions, type KanbanValue, type SaveState } from "@/components/keyframery/kanban"
import BoardRecipe from "./BoardRecipe.vue"
import { fulfilment, largeValue, metadata as metadataById, release, type Fixture } from "./fixtures"

const props = withDefaults(defineProps<{
  fixture?: Fixture
  density?: KanbanOptions["density"]
  controlsStyle?: CSSProperties
  progressLimit?: number
  counts?: boolean
  metadata?: boolean
  covers?: boolean
  selectable?: boolean
  allowCardDrag?: boolean
  allowColumnDrag?: boolean
  readOnly?: boolean
  disabled?: boolean
  wipMode?: KanbanOptions["wipMode"]
  autoplay?: boolean
}>(), {
  fixture: "release", counts: true, metadata: true, selectable: true, allowCardDrag: true, allowColumnDrag: true,
  wipMode: "hard", density: "comfortable",
})

const data = shallowRef(props.fixture === "large" ? largeValue() : props.fixture === "fulfilment" ? fulfilment : release)
const value = computed(() => {
  const next = data.value
  const column = next.columns.progress
  return column && props.progressLimit !== undefined && column.wipLimit !== props.progressLimit
    ? { ...next, columns: { ...next.columns, progress: { ...column, wipLimit: props.progressLimit } } }
    : next
})
const label = props.fixture === "triage" ? "Checkout triage" : props.fixture === "large" ? "Shipment checks" : props.fixture === "fulfilment" ? "Order fulfilment" : "Checkout release"
const filter = ref("")
const visible = computed(() => filter.value ? Object.keys(value.value.cards).filter(id => metadataById[id]?.label === filter.value) : undefined)
const log = shallowRef<Pick<KanbanChangeDetails, "reason" | "source" | "operationId" | "command">[]>([])
const saveState = shallowRef<SaveState>({ status: "idle" })
const revision = ref(0)
const releaseWidth = "clamp(13rem, calc((100cqi - var(--kanban-rail-width,2.75rem) - 4 * var(--kanban-gap,.75rem) - 2px) / 4), 18rem)"
const triageWidth = "max(14rem, calc((100cqi - 2 * var(--kanban-rail-width,2.75rem) - 4 * var(--kanban-gap,.75rem) - 2px) / 3))"
const style = computed(() => ({
  ...(props.fixture === "triage" ? { "--kanban-column-width": triageWidth }
    : props.fixture !== "large" && props.fixture !== "fulfilment" ? { "--kanban-column-width": releaseWidth } : {}),
  ...props.controlsStyle,
}))
const largeWindow = { estimatedCardHeight: 86, overscan: 4 }
const selected = props.fixture === "triage" ? ["CHK-171", "CHK-176"] : undefined
const collapsed = props.fixture === "triage" ? ["shipped"] : undefined
const testing = import.meta.env.DEV && props.fixture !== "large"
let pending: { id: string; revision: number } | undefined
let timer: ReturnType<typeof setTimeout> | undefined
const retry = shallowRef<BoardCommand>()

onBeforeUnmount(() => clearTimeout(timer))

function onChange(next: KanbanValue, details: KanbanChangeDetails) {
  if (testing) {
    const { operationId, reason, source, command } = details
    log.value = [...log.value, { operationId, reason, source, command }]
  }
  if (props.fixture === "save" && pending) { details.cancel(); return }
  const before = value.value
  data.value = next
  if (props.fixture !== "save") return
  const command = details.command
  const operation = { id: details.operationId, revision: revision.value }
  pending = operation
  saveState.value = { status: "saving", operationId: operation.id }
  const rejectMove = operation.revision === 0 && command.type === "move-cards"
  timer = setTimeout(() => {
    if (pending !== operation) return
    pending = undefined
    revision.value++
    if (rejectMove) {
      retry.value = command
      data.value = before
      saveState.value = { status: "rejected", operationId: operation.id, message: "Couldn’t save the move. Another teammate changed the board. The cards are back in their previous column." }
    } else {
      retry.value = undefined
      saveState.value = { status: "saved", operationId: operation.id }
    }
  }, rejectMove ? 1100 : 420)
}
</script>

<template>
  <div :data-kanban-triage="fixture === 'triage' ? '' : undefined" class="relative w-full min-w-0 max-w-[var(--kanban-demo-width,76.25rem)]">
    <Kanban :label="label" :value="value" :on-value-change="onChange" :default-selected="selected" :default-collapsed="collapsed"
      :windowing="fixture === 'large' ? largeWindow : false" :visible-card-ids="visible" :read-only="readOnly" :disabled="disabled"
      :allow-card-drag="allowCardDrag" :allow-column-drag="allowColumnDrag" :selectable="selectable"
      :style="style" :density="fixture === 'triage' ? 'compact' : density" :wip-mode="wipMode" :revision="fixture === 'save' ? revision : undefined" :save-state="saveState">
      <BoardRecipe :fixture="fixture" :label="label" :counts="counts" :metadata="metadata" :covers="covers || fixture === 'details'"
        :story="autoplay && fixture === 'release'" :filter="filter" :retry="retry" @filter="filter = $event" />
    </Kanban>
    <div v-if="testing" hidden :data-kanban-change="JSON.stringify(log)" :data-kanban-value="JSON.stringify(value)" />
  </div>
</template>
