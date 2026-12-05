<script lang="ts">
  import { onMount } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Field, FieldControl, FieldError, FieldLabel } from "$lib/components/keyframery/field"
  import { Input } from "$lib/components/keyframery/input"
  import { KanbanEditor, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import { Kbd } from "$lib/components/keyframery/kbd"
  import { Textarea } from "$lib/components/keyframery/textarea"
  import { row, sameFields } from "./fixture"
  import Icon from "./icon.svelte"

  let { repeat = false }: { repeat?: boolean } = $props()
  const board = useKanban()
  const model = useKanbanState((state) => [state.editor, state.editor?.cardId
    ? state.value.cards[state.editor.cardId]?.title
    : state.editor?.columnId && state.editor.kind === "column" ? state.value.columns[state.editor.columnId]?.title : ""] as const, sameFields)
  const id = $props.id()
  let composing = false
  let input: HTMLInputElement | HTMLTextAreaElement | null = null
  const [editor, title] = $derived($model)
  const label = $derived(editor?.kind === "card" ? "Card title" : "Column title")
  const quick = $derived(editor?.kind === "card" && !editor.cardId)

  onMount(() => {
    input = document.querySelector(`[data-kanban-editor-input="${id}"]`)
    input?.focus()
    input?.select()
    input?.scrollIntoView({ block: "nearest", inline: "nearest" })
  })
</script>

{#if editor}
  <KanbanEditor
    data-kanban-composer={quick ? "" : undefined}
    onsubmit={(event) => {
      event.preventDefault()
      if (!input || composing) return
      if (board.submitEditor(input.value, event, quick && repeat) && quick && repeat) {
        input.value = ""
        input.focus()
      }
    }}
    onkeydown={(event) => {
      if (event.isComposing || composing) {
        if (event.key === "Enter") event.preventDefault()
        return
      }
      if (event.key === "Escape") {
        event.preventDefault()
        event.stopPropagation()
        board.closeEditor()
      }
      if (quick && event.key === "Enter" && !event.shiftKey) {
        event.preventDefault()
        event.currentTarget.requestSubmit()
      }
    }}
  >
    <Field invalid={Boolean(editor.error)}>
      <FieldLabel class="sr-only">{label}</FieldLabel>
      <FieldControl defaultValue={title ?? ""} placeholder={quick ? "What needs doing?" : label} data-kanban-editor-input={id} oncompositionstart={() => { composing = true }} oncompositionend={() => { composing = false }}>
        {#snippet render({ props })}
          {#if quick}
            <Textarea {...props} rows={1} class="min-h-0 max-h-[3lh] resize-none border-0 bg-transparent p-0 shadow-none! outline-none! [field-sizing:content]" />
          {:else}
            <Input {...props} />
          {/if}
        {/snippet}
      </FieldControl>
      {#if editor.error}<FieldError match>{editor.error}</FieldError>{/if}
    </Field>
    {#if quick}
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span data-kanban-key-hint="true" class="flex flex-wrap items-center gap-1 text-[length:var(--kanban-id-size,.71875rem)] text-muted-foreground"><Kbd>Enter</Kbd> add <Kbd>Esc</Kbd> cancel</span>
        <div class="ms-auto flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Cancel" onclick={() => board.closeEditor()}><Icon name="X" /></Button>
          <Button variant="primary" type="submit" size="sm">Add</Button>
        </div>
      </div>
    {:else}
      <div class={row}>
        <Button variant="primary" type="submit" size="sm">Save</Button>
        <Button variant="ghost" type="button" size="sm" onclick={() => board.closeEditor()}>Cancel</Button>
      </div>
    {/if}
  </KanbanEditor>
{/if}
