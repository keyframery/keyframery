<script lang="ts">
  import { KanbanColumnPicker, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"

  import type { Board } from "./data"
  import { count } from "./format"
  import { useLanguage } from "./i18n"
  import { Choice } from "./kit"
  import { useStageTitle, useTaskText } from "./tasks-strings"

  let { board }: { board: Board } = $props()
  const api = useKanban()
  const active = useKanbanState((state) => state.activeColumn)
  const orders = useKanbanState((state) => state.value.cardOrder)
  const stage = useStageTitle()
  const taskText = useTaskText()
  const language = useLanguage()
</script>

<KanbanColumnPicker class="mb-2 [&>[data-slot=select-trigger]]:w-full">
  <Choice label={taskText("Stage")} value={$active || board.columns[0]?.id || null} onChange={(id) => api.showColumn(id)}
    options={board.columns.map((column) => ({ value: column.id, label: `${stage(column.title)} (${count($orders[column.id]?.length ?? 0, language())})` }))} />
</KanbanColumnPicker>
