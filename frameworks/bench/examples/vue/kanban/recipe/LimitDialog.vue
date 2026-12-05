<script setup lang="ts">
import { computed, ref } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/keyframery/dialog"
import { Input } from "@/components/keyframery/input"
import { useKanban, useKanbanState } from "@/components/keyframery/kanban"

const props = defineProps<{ id: string }>()
const emit = defineEmits<{ close: [] }>()
const api = useKanban()
const column = useKanbanState(s => s.value.columns[props.id])
const message = useKanbanState(s => s.message)
const input = ref(column.value?.wipLimit?.toString() ?? "")
const denied = ref(false)
const valid = computed(() => !input.value.trim() || /^\d+$/.test(input.value.trim()) && Number.isSafeInteger(Number(input.value)))

function submit(event: SubmitEvent) {
  if (!valid.value) return
  if (api.setColumnLimit(props.id, input.value.trim() ? Number(input.value) : undefined, event)) emit("close")
  else denied.value = true
}
</script>

<template>
  <Dialog v-if="column" open @open-change="open => { if (!open) emit('close') }">
    <DialogContent>
      <DialogTitle>Limit for {{ column.title }}</DialogTitle>
      <DialogDescription>Leave the limit blank to allow any number of cards.</DialogDescription>
      <form class="grid gap-3" @submit.prevent="submit">
        <Input inputmode="numeric" aria-label="Card limit" :value="input" @input="input = ($event.target as HTMLInputElement).value; denied = false" />
        <p v-if="!valid" class="text-xs text-destructive">Enter zero or a positive whole number.</p>
        <p v-if="denied" role="alert" class="text-xs text-destructive">{{ message }}</p>
        <DialogFooter><DialogClose>Cancel</DialogClose><Button type="submit" variant="primary" :disabled="!valid">Save limit</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
