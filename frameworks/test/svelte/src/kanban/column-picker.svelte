<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { KanbanColumnCount, KanbanColumnPicker, KanbanColumnReason, kanbanProjection, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"
  import Choice from "./choice.svelte"
  import { sameFields, smallKey } from "./fixture"
  import Icon from "./icon.svelte"

  let { counts }: { counts: boolean } = $props()
  const board = useKanban()
  const model = useKanbanState((state) => [state.value, state.activeColumn, state.drag, state.wipMode] as const, sameFields)
  const [value, activeColumn, drag, wipMode] = $derived($model)
  const order = $derived(value.columnOrder)
  const index = $derived(Math.max(0, order.indexOf(activeColumn)))
  const active = $derived(value.columns[order[index]])
  const aim = $derived(drag?.kind === "card" && !drag.pointer ? drag.target?.columnId : undefined)
  const target = $derived(aim && aim !== order[index] ? aim : "")
  const items = $derived(order.map((id) => {
    const column = value.columns[id]
    const { projected, limit } = kanbanProjection({ value, drag, wipMode }, id)
    return { id, title: counts ? `${column.title} · ${projected}${limit === undefined ? "" : ` / ${limit}`}` : column.title }
  }))
</script>

{#if active}
  {#snippet valueLabel()}<span class="flex min-w-0 items-center gap-1"><span class="truncate">{active?.title}</span><span aria-hidden="true">·</span><KanbanColumnCount value={active?.id ?? ""} data-kanban-picker-count="true" class="shrink-0" /></span>{/snippet}
  <KanbanColumnPicker aria-label="Board columns">
    <Choice name="Column" value={active?.id ?? ""} {items} valueLabel={counts ? valueLabel : undefined} onChange={(id) => board.showColumn(id)} virtualFocus />
    <span dir="ltr" class="ms-auto whitespace-nowrap text-xs tabular-nums text-muted-foreground">{index + 1} / {order.length}</span>
    <Button variant="ghost" class={smallKey} aria-label="Previous column" disabled={index === 0} onclick={() => board.showColumn(order[index - 1])}><span class="rtl:rotate-180"><Icon name="ArrowLeft" /></span></Button>
    <Button variant="ghost" class={smallKey} aria-label="Next column" disabled={index === order.length - 1} onclick={() => board.showColumn(order[index + 1])}><span class="rtl:rotate-180"><Icon name="ArrowRight" /></span></Button>
  </KanbanColumnPicker>
  {#if target}
    <div data-kanban-mobile-aim="true" aria-hidden="true" class="text-xs text-muted-foreground">
      <span class="font-medium">{value.columns[target]?.title}</span>
      <KanbanColumnCount value={target} />
      <KanbanColumnReason value={target} />
    </div>
  {/if}
{/if}
