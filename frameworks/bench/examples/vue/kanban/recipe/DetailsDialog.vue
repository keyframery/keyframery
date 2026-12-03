<script setup lang="ts">
import { ref } from "vue"
import { Button } from "@/components/keyframery/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/keyframery/dialog"
import { Field, FieldControl, FieldLabel } from "@/components/keyframery/field"
import { Input } from "@/components/keyframery/input"
import { useKanbanState } from "@/components/keyframery/kanban"
import { metadata, owners, row, type Detail } from "./fixtures"
import ReleaseCover from "./ReleaseCover.vue"

const props = defineProps<{ id: string; detail?: Detail }>()
const emit = defineEmits<{ close: []; save: [detail: Detail] }>()
const state = useKanbanState()
const source = metadata[props.id]
const comment = ref("")
const draft = ref(props.detail ? { ...props.detail, comments: [...props.detail.comments] } : { label: source?.label ?? "", due: source?.date ?? "", attachment: "", checked: false, comments: [] })
function addComment() {
  if (!comment.value.trim()) return
  draft.value = { ...draft.value, comments: [...draft.value.comments, comment.value.trim()] }
  comment.value = ""
}
</script>

<template>
  <Dialog open @open-change="open => { if (!open) emit('close') }">
    <DialogContent data-kanban-details class="max-h-[min(680px,90dvh)] overflow-y-auto">
      <DialogTitle>{{ state.value.cards[id]?.title }}</DialogTitle>
      <DialogDescription>{{ id }}{{ source ? ` · ${owners[source.owner]}` : "" }}</DialogDescription>
      <div class="grid gap-4 text-sm">
        <template v-if="id === 'CHK-171'">
          <ReleaseCover />
          <p>Retain the shipping fields when a buyer retries a declined payment. Clear the fields after checkout succeeds.</p>
        </template>
        <div class="grid grid-cols-2 gap-3">
          <Field><FieldLabel>Label</FieldLabel><FieldControl :disabled="state.readOnly" :value="draft.label" @input="draft.label = ($event.target as HTMLInputElement).value" /></Field>
          <Field><FieldLabel>Due date</FieldLabel><FieldControl :disabled="state.readOnly" :value="draft.due" @input="draft.due = ($event.target as HTMLInputElement).value" /></Field>
        </div>
        <Field><FieldLabel>Attachment reference</FieldLabel><FieldControl :disabled="state.readOnly" :value="draft.attachment" placeholder="QA recording URL or file name" @input="draft.attachment = ($event.target as HTMLInputElement).value" /></Field>
        <label :class="row"><input v-model="draft.checked" type="checkbox" :disabled="state.readOnly" /> QA payment retry verified</label>
        <section aria-label="Activity" class="grid gap-2">
          <h3 class="font-medium">Activity</h3>
          <p class="text-muted-foreground">Added to the checkout board.</p>
          <p v-for="(text, index) in draft.comments" :key="index" class="rounded-md bg-muted px-3 py-2">{{ text }}</p>
          <form v-if="!state.readOnly" :class="row" @submit.prevent="addComment">
            <Input aria-label="Comment" :value="comment" @input="comment = ($event.target as HTMLInputElement).value" />
            <Button type="submit" size="sm" :disabled="!comment.trim()">Comment</Button>
          </form>
        </section>
      </div>
      <DialogFooter>
        <DialogClose>{{ state.readOnly ? "Close" : "Cancel" }}</DialogClose>
        <Button v-if="!state.readOnly" variant="primary" @click="emit('save', { ...draft, comments: [...draft.comments] })">Save details</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
