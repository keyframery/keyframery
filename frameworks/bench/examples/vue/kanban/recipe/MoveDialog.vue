<script setup lang="ts">
import { computed, ref } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/keyframery/dialog"
import { useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import Choice from "./Choice.vue"
import { destinationOptions, panel, sameFields } from "./fixtures"

const props = defineProps<{ ids: string[] }>()
const emit = defineEmits<{ close: [] }>()
const api = useKanban()
const state = useKanbanState(s => ({ value: s.value, filter: s.visibleCardIds, mode: s.wipMode, message: s.message }), sameFields)
const value = computed(() => state.value.value)
const origin = computed(() => value.value.columnOrder.find(id => value.value.cardOrder[id].includes(props.ids[0])))
const options = computed(() => destinationOptions(value.value, props.ids, state.value.mode, state.value.filter ? origin.value : undefined))
const column = ref(options.value.find(item => item.id === origin.value && !item.disabled)?.id ?? options.value.find(item => !item.disabled)?.id ?? "")
const position = ref<"top" | "bottom" | "after">("bottom")
const anchor = ref("")
const denied = ref(false)
const targetIds = computed(() => (value.value.cardOrder[column.value] ?? []).filter(id => !props.ids.includes(id)))
const target = computed(() => targetIds.value.includes(anchor.value) ? anchor.value : targetIds.value[0])
const index = computed(() => position.value === "top" ? 0 : position.value === "after" && target.value ? targetIds.value.indexOf(target.value) + 1 : undefined)
const current = computed(() => options.value.find(option => option.id === column.value))

function move(event: MouseEvent) {
  if (api.moveCards(props.ids, column.value, state.value.filter ? undefined : index.value, event)) emit("close")
  else denied.value = true
}
</script>

<template>
  <Dialog open @open-change="open => { if (!open) emit('close') }">
    <DialogContent final-focus="none" data-kanban-move-dialog="true">
      <DialogTitle>{{ ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards` }}</DialogTitle>
      <DialogDescription>Choose where the work goes next.</DialogDescription>
      <div :class="panel">
        <Choice name="Destination" :value="column" :items="options" @change="column = $event; denied = false" />
        <SegmentedControl v-if="!state.filter" aria-label="Position" :value="position" @value-change="next => { if (next === 'top' || next === 'bottom' || next === 'after') position = next }">
          <SegmentedControlItem value="top">Top</SegmentedControlItem>
          <SegmentedControlItem value="bottom">Bottom</SegmentedControlItem>
          <SegmentedControlItem value="after" :disabled="!targetIds.length">After card</SegmentedControlItem>
        </SegmentedControl>
        <Choice v-if="!state.filter && position === 'after' && target" name="After card" :value="target"
          :items="targetIds.map(id => ({ id, title: `${id} · ${value.cards[id].title}` }))" @change="anchor = $event" />
        <p v-if="current" data-kanban-move-projection="true" :data-over="current.limit !== undefined && current.projected > current.limit ? '' : undefined" class="text-xs text-muted-foreground">
          {{ current.disabled ? "Destination is full." : `${current.projected}${current.limit === undefined ? "" : ` / ${current.limit}`} cards after move` }}
        </p>
        <p v-if="denied" role="alert" class="text-xs text-destructive">{{ state.message }}</p>
      </div>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" :disabled="!current || current.disabled" @click="move">Move</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
