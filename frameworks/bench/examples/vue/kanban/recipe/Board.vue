<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from "vue"

import { Kanban, type BoardCommand, type KanbanChangeDetails, type KanbanValue, type SaveState } from "@/components/keyframery/kanban"
import BoardRecipe from "./BoardRecipe.vue"
import { fulfilment, largeValue, metadata, release, type Fixture } from "./fixtures"

const props = withDefaults(defineProps<{ fixture?: Fixture; readOnly?: boolean; disabled?: boolean; wipMode?: "hard" | "warn" }>(), { fixture: "release" })
const value = shallowRef(props.fixture === "large" ? largeValue() : props.fixture === "fulfilment" ? fulfilment : release)
const label = props.fixture === "triage" ? "Checkout triage" : props.fixture === "large" ? "Shipment checks" : props.fixture === "fulfilment" ? "Order fulfilment" : "Checkout release"
const filter = ref("")
const visible = computed(() => filter.value ? Object.keys(value.value.cards).filter(id => metadata[id]?.label === filter.value) : undefined)
const log = shallowRef<Pick<KanbanChangeDetails, "reason" | "source" | "operationId" | "command">[]>([])
const saveState = shallowRef<SaveState>({ status: "idle" })
const revision = ref(0)
const triageLayout = "[&_[data-slot=kanban-column]:not([data-collapsed])]:rounded-none [&_[data-slot=kanban-column]:not([data-collapsed])]:border-s [&_[data-slot=kanban-column]:not([data-collapsed])]:border-border [&_[data-slot=kanban-column]:not([data-collapsed])]:shadow-none! [&_[data-slot=kanban-card]]:rounded-none [&_[data-slot=kanban-card]]:border-b [&_[data-slot=kanban-card]]:border-border [&_[data-slot=kanban-card]]:shadow-none! [&_[data-slot=kanban-list]]:gap-0!"
const triageWidth = "max(15rem, calc((100cqi - 4rem - 3 * var(--kanban-gap, .875rem) - 2px) / 3))"
const draftWindow = { estimatedCardHeight: 86, overscan: 4 }
const selected = props.fixture === "triage" ? ["CHK-171", "CHK-176"] : undefined
const collapsed = props.fixture === "triage" ? ["shipped"] : undefined
const testing = import.meta.env.DEV && props.fixture !== "large"
let pending: { id: string; revision: number } | undefined
let timer: ReturnType<typeof setTimeout> | undefined
let retry: BoardCommand | undefined

onBeforeUnmount(() => clearTimeout(timer))

function onChange(next: KanbanValue, details: KanbanChangeDetails) {
  if (testing) {
    const { operationId, reason, source, command } = details
    log.value = [...log.value, { operationId, reason, source, command }]
  }
  if (props.fixture === "save" && pending) { details.cancel(); return }
  const before = value.value
  value.value = next
  if (props.fixture !== "save") return
  const command = details.command
  const operation = { id: details.operationId, revision: revision.value }
  pending = operation
  saveState.value = { status: "saving", operationId: operation.id }
  timer = setTimeout(() => {
    if (pending !== operation || revision.value !== operation.revision) return
    pending = undefined
    revision.value++
    if (operation.revision === 0 && command.type === "move-cards") {
      retry = command
      value.value = before
      saveState.value = { status: "rejected", operationId: operation.id, message: "Couldn’t save the move. Another teammate changed the board. The cards are back in their previous column." }
    } else {
      retry = undefined
      saveState.value = { status: "saved", operationId: operation.id }
    }
  }, 420)
}
</script>

<template>
  <div class="relative w-full min-w-0 max-w-[1220px]">
    <Kanban :label="label" :value="value" :on-value-change="onChange" :default-selected="selected" :default-collapsed="collapsed"
      :windowing="fixture === 'large' ? draftWindow : false" :visible-card-ids="visible" :read-only="readOnly" :disabled="disabled"
      :class="fixture === 'triage' ? triageLayout : undefined" :style="fixture === 'triage' ? { '--kanban-column-width': triageWidth } : undefined"
      :density="fixture === 'triage' ? 'compact' : 'comfortable'" :wip-mode="wipMode" :revision="fixture === 'save' ? revision : undefined" :save-state="saveState">
      <BoardRecipe :fixture="fixture" :label="label" :covers="fixture === 'details'" :filter="filter" :retry="retry" @filter="filter = $event" />
    </Kanban>
    <div v-if="testing" hidden :data-kanban-change="JSON.stringify(log)" :data-kanban-value="JSON.stringify(value)" />
  </div>
</template>
