<script lang="ts">
  import { onMount } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Field, FieldControl, FieldError, FieldLabel } from "$lib/components/keyframery/field"
  import { Input } from "$lib/components/keyframery/input"
  import { KanbanEditor, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import { row } from "./fixture"

  const board = useKanban()
  const model = useKanbanState()
  const id = $props.id()
  let composing = false
  let input: HTMLInputElement | null = null
  const editor = $derived($model.editor)
  const label = $derived(editor?.kind === "card" ? "Card title" : "Column title")
  const title = $derived.by(() => {
    const { value } = $model
    if (editor?.cardId) return value.cards[editor.cardId]?.title ?? ""
    if (editor?.kind === "column" && editor.columnId) return value.columns[editor.columnId]?.title ?? ""
    return ""
  })

  onMount(() => {
    input = document.querySelector<HTMLInputElement>(`[data-kanban-editor-input="${id}"]`)
    input?.focus()
    input?.select()
  })
</script>

{#if editor}
  <KanbanEditor
    class="grid gap-2 py-2"
    onsubmit={(event) => {
      event.preventDefault()
      if (!composing && input) board.submitEditor(input.value, event)
    }}
    onkeydown={(event) => {
      if (event.key === "Escape" && !event.isComposing) {
        event.stopPropagation()
        board.closeEditor()
      }
      if (event.key === "Enter" && (event.isComposing || composing)) event.preventDefault()
    }}
  >
    <Field invalid={Boolean(editor.error)}>
      <FieldLabel class="sr-only">{label}</FieldLabel>
      <FieldControl defaultValue={title} placeholder={label} data-kanban-editor-input={id} oncompositionstart={() => { composing = true }} oncompositionend={() => { composing = false }}>
        {#snippet render({ props })}<Input {...props} />{/snippet}
      </FieldControl>
      {#if editor.error}<FieldError match>{editor.error}</FieldError>{/if}
    </Field>
    <span class={row}>
      <Button variant="primary" type="submit" size="sm">Save</Button>
      <Button variant="ghost" type="button" size="sm" onclick={() => board.closeEditor()}>Cancel</Button>
    </span>
  </KanbanEditor>
{/if}
