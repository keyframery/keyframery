<script lang="ts">
  import { KanbanColumnPicker, useKanban, useKanbanState } from "$lib/components/keyframery/kanban"

  import { candidateStages } from "./data"
  import { stageName } from "./hiring-kit"
  import { useT } from "./i18n"
  import { Choice } from "./kit"

  const t = useT()
  const board = useKanban()
  const active = useKanbanState((state) => state.activeColumn)
</script>

<KanbanColumnPicker>
  <Choice label={t("Pipeline stage")} value={$active || candidateStages[0].id}
    options={candidateStages.map((stage) => ({ value: stage.id, label: t(stageName(stage.id)) }))}
    onChange={(stage) => board.showColumn(stage)} />
</KanbanColumnPicker>
