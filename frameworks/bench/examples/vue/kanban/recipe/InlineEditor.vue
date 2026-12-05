<script setup lang="ts">
import { computed, nextTick, onMounted, ref, useTemplateRef, type ComponentPublicInstance } from "vue"
import { X } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { Field, FieldControl, FieldError, FieldLabel } from "@/components/keyframery/field"
import { Input } from "@/components/keyframery/input"
import { KanbanEditor, useKanban, useKanbanState } from "@/components/keyframery/kanban"
import { Kbd } from "@/components/keyframery/kbd"
import { Textarea } from "@/components/keyframery/textarea"
import Icon from "./Icon.vue"
import { row } from "./fixtures"

const props = defineProps<{ repeat?: boolean }>()
const api = useKanban()
const editor = useKanbanState(s => s.editor)
const form = useTemplateRef<ComponentPublicInstance>("form")
const title = ref(api.editorTitle())
const composing = ref(false)
const label = computed(() => editor.value?.kind === "card" ? "Card title" : "Column title")
const quick = computed(() => editor.value?.kind === "card" && !editor.value.cardId)

onMounted(async () => {
  await nextTick()
  const input = (form.value?.$el as HTMLElement | undefined)?.querySelector<HTMLInputElement | HTMLTextAreaElement>("input, textarea")
  input?.focus()
  input?.select()
  input?.scrollIntoView({ block: "nearest", inline: "nearest" })
})

function keydown(event: KeyboardEvent) {
  if (event.isComposing || composing.value) {
    if (event.key === "Enter") event.preventDefault()
    return
  }
  if (event.key === "Escape") {
    event.preventDefault()
    event.stopPropagation()
    api.closeEditor()
  }
  if (quick.value && event.key === "Enter" && !event.shiftKey) {
    event.preventDefault()
    ;(event.currentTarget as HTMLFormElement).requestSubmit()
  }
}

function submit(event: SubmitEvent) {
  event.preventDefault()
  const keepOpen = quick.value && props.repeat
  if (!composing.value && api.submitEditor(title.value, event, keepOpen) && keepOpen) {
    title.value = ""
    ;(event.currentTarget as HTMLFormElement).querySelector("textarea")?.focus()
  }
}
</script>

<template>
  <KanbanEditor v-if="editor" ref="form" :data-kanban-composer="quick ? '' : undefined" @submit="submit" @keydown="keydown">
    <Field :invalid="Boolean(editor.error)">
      <FieldLabel class="sr-only">{{ label }}</FieldLabel>
      <FieldControl>
        <template #render="{ props: control }">
          <Textarea v-if="quick" v-bind="control" :rows="1" class="min-h-0 max-h-[3lh] resize-none border-0 bg-transparent p-0 shadow-none! outline-none! [field-sizing:content]"
            :value="title" placeholder="What needs doing?" @input="title = ($event.target as HTMLTextAreaElement).value" @compositionstart="composing = true" @compositionend="composing = false" />
          <Input v-else v-bind="control" :value="title" :placeholder="label" @input="title = ($event.target as HTMLInputElement).value" @compositionstart="composing = true" @compositionend="composing = false" />
        </template>
      </FieldControl>
      <FieldError v-if="editor.error" match>{{ editor.error }}</FieldError>
    </Field>
    <div v-if="quick" class="flex flex-wrap items-center justify-between gap-2">
      <span data-kanban-key-hint="true" class="flex flex-wrap items-center gap-1 text-[length:var(--kanban-id-size,.71875rem)] text-muted-foreground"><Kbd>Enter</Kbd> add <Kbd>Esc</Kbd> cancel</span>
      <div class="ms-auto flex items-center gap-1">
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" @click="api.closeEditor()"><Icon :glyph="X" /></Button>
        <Button variant="primary" type="submit" size="sm">Add</Button>
      </div>
    </div>
    <div v-else :class="row">
      <Button variant="primary" type="submit" size="sm">Save</Button>
      <Button variant="ghost" type="button" size="sm" @click="api.closeEditor()">Cancel</Button>
    </div>
  </KanbanEditor>
</template>
