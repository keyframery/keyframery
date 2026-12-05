<script setup lang="ts">
import { computed, ref } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/keyframery/dialog"
import { useKanban, useKanbanState } from "@/components/keyframery/kanban"
import Choice from "./Choice.vue"

const props = defineProps<{ ids: string[] }>()
const emit = defineEmits<{ close: [] }>()
const api = useKanban()
const state = useKanbanState()
const value = computed(() => state.value.value)
const origin = computed(() => value.value.columnOrder.find(id => value.value.cardOrder[id].includes(props.ids[0])))
const column = ref(state.value.visibleCardIds ? value.value.columnOrder.find(id => id !== origin.value) ?? "" : origin.value ?? "")
const position = ref("bottom")
const anchor = ref("")
const positions = [{ id: "top", title: "Top" }, { id: "bottom", title: "Bottom" }, { id: "before", title: "Before card" }, { id: "after", title: "After card" }]
const available = computed(() => value.value.columnOrder.filter(id => !state.value.visibleCardIds || id !== origin.value).map(id => value.value.columns[id]))
const targetIds = computed(() => (value.value.cardOrder[column.value] ?? []).filter(id => !props.ids.includes(id)))
const target = computed(() => targetIds.value.includes(anchor.value) ? anchor.value : targetIds.value[0])
const index = computed(() => position.value === "top" ? 0 : position.value === "bottom" || !target.value ? undefined : targetIds.value.indexOf(target.value) + (position.value === "after" ? 1 : 0))

function move(event: MouseEvent) {
  try {
    api.moveCards(props.ids, column.value, state.value.visibleCardIds ? undefined : index.value, event)
  } finally {
    emit("close")
  }
}
</script>

<template>
  <Dialog open @open-change="open => { if (!open) emit('close') }">
    <DialogContent final-focus="none">
      <DialogTitle>{{ ids.length === 1 ? `Move ${ids[0]}` : `Move ${ids.length} cards` }}</DialogTitle>
      <DialogDescription>Choose the column and position.</DialogDescription>
      <div class="grid gap-4">
        <Choice name="Destination" :value="column" :items="available" @change="column = $event" />
        <Choice v-if="!state.visibleCardIds" name="Position" :value="position" :items="targetIds.length ? positions : positions.slice(0, 2)" @change="position = $event" />
        <Choice v-if="!state.visibleCardIds && ['before', 'after'].includes(position) && target" name="At card" :value="target" :items="targetIds.map(id => ({ id, title: `${id} · ${value.cards[id].title}` }))" @change="anchor = $event" />
      </div>
      <DialogFooter>
        <DialogClose>Cancel</DialogClose>
        <Button variant="primary" :disabled="!column" @click="move">Move</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
