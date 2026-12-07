<script lang="ts">
  import { KanbanColumnPicker, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"

  import type { DealStage } from "./data"
  import { translate, useT } from "./i18n"
  import { Choice } from "./kit"

  let { stages }: { stages: DealStage[] } = $props()
  const board = useKanban()
  const active = useKanbanState((state) => state.activeColumn)
  const t = useT()
</script>

<KanbanColumnPicker>
  <Choice label={t("Pipeline stage")} value={$active || stages[0]?.id || null}
    options={stages.map((stage) => ({ value: stage.id, label: translate(t.language, stage.name) }))} onChange={(stage) => board.showColumn(stage)} />
</KanbanColumnPicker>
