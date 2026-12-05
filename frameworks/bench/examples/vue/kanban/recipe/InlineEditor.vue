<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, type ComponentPublicInstance } from "vue"
import { Button } from "@/components/keyframery/button"
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/keyframery/field"
import { Input } from "@/components/keyframery/input"
import { KanbanEditor, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { row } from "./fixtures"

const api = useKanban()
const state = useKanbanState()
const editor = computed(() => state.value.editor)
const form = useTemplateRef<ComponentPublicInstance>("form")
const title = ref(api.editorTitle())
const composing = ref(false)
const label = computed(() => editor.value?.kind === "card" ? "Card title" : "Column title")

onMounted(async () => {
  await nextTick()
  const input = (form.value?.$el as HTMLElement | undefined)?.querySelector("input")
  input?.focus()
  input?.select()
})

function keydown(event: KeyboardEvent) {
  if (event.key === "Escape" && !event.isComposing) {
    event.stopPropagation()
    api.closeEditor()
  }
  if (event.key === "Enter" && (event.isComposing || composing.value)) event.preventDefault()
}

function submit(event: SubmitEvent) {
  event.preventDefault()
  if (!composing.value) api.submitEditor(title.value, event)
}
</script>

<template>
  <KanbanEditor ref="form" class="grid gap-2 py-2" @submit="submit" @keydown="keydown">
    <Field :invalid="Boolean(editor?.error)">
      <FieldLabel class="sr-only">{{ label }}</FieldLabel>
      <FieldControl>
        <template #render="{ props }">
          <Input v-bind="props" :value="title" :placeholder="label" @input="title = ($event.target as HTMLInputElement).value" @compositionstart="composing = true" @compositionend="composing = false" />
        </template>
      </FieldControl>
      <FieldError v-if="editor?.error" match>{{ editor.error }}</FieldError>
    </Field>
    <span :class="row">
      <Button variant="primary" type="submit" size="sm">Save</Button>
      <Button variant="ghost" type="button" size="sm" @click="api.closeEditor()">Cancel</Button>
    </span>
  </KanbanEditor>
</template>
