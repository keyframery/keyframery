"use client"

import { kanbanCountText } from "@/components/primitives/kanban"
import { KanbanColumnCount } from "@/components/ui/kanban"

import { count, counted } from "./format"
import { useLanguage, useT } from "./i18n"

export function PipelineColumnCount({ value, total, className }: { value: string; total: number; className?: string }) {
  const t = useT()
  const language = useLanguage()
  return (
    <KanbanColumnCount value={value} className={className} aria-label={counted(t, total, "{count} card", "{count} cards")}>
      {(state) => kanbanCountText({ ...state, text: count(state.projected, language) })}
    </KanbanColumnCount>
  )
}
