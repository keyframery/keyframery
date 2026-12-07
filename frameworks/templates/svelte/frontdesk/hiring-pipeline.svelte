<script lang="ts">
  import { GripVertical } from "@lucide/svelte"
  import {
    Kanban, KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle, KanbanColumn, KanbanColumnBody,
    KanbanColumnCount, KanbanColumnHeader, KanbanColumnTitle, KanbanDropIndicator, KanbanEmpty, KanbanList,
    KanbanViewport, type KanbanChangeDetails, type KanbanValue,
  } from "$lib/components/keyframery/kanban"

  import { candidateStages, type Candidate, type CandidateStage, type Job } from "./data"
  import { useDashboardFormat } from "./dashboard-widgets"
  import { candidatePath, type MoveCandidate, stageColor, stageName } from "./hiring-kit"
  import StageMenu from "./hiring-stage-menu.svelte"
  import StagePicker from "./hiring-stage-picker.svelte"
  import { useT } from "./i18n"
  import { icon, InlineLink, PersonAvatar } from "./kit"
  import { Roll } from "$lib/components/keyframery/badge"
  import { count, counted } from "./format"
  import { fill } from "./team-strings"

  let { candidates, jobs, editable, move, showJob = true }: { candidates: Candidate[]; jobs: Job[]; editable: boolean; move: MoveCandidate; showJob?: boolean } = $props()
  const t = useT()
  const format = useDashboardFormat()
  let byId = $derived(new Map(candidates.map((candidate) => [candidate.id, candidate])))
  let jobTitle = $derived(new Map(jobs.map((job) => [job.id, job.title])))
  let ordered = $derived([...candidates].sort((a, b) => b.appliedAt.localeCompare(a.appliedAt)))
  let value: KanbanValue = $derived({
    columnOrder: candidateStages.map((stage) => stage.id),
    columns: Object.fromEntries(candidateStages.map((stage) => [stage.id, { id: stage.id, title: t(stageName(stage.id)) }])),
    cards: Object.fromEntries(ordered.map((candidate) => [candidate.id, { id: candidate.id, title: candidate.name }])),
    cardOrder: Object.fromEntries(candidateStages.map((stage) => [stage.id, ordered.filter((candidate) => candidate.stage === stage.id).map((candidate) => candidate.id)])),
  })

  function moveCard(_: KanbanValue, details: KanbanChangeDetails) {
    if (details.command.type !== "move-cards") return
    const { cardIds, to } = details.command.move
    const candidate = byId.get(cardIds[0])
    if (!candidate || !move(candidate, to.columnId as CandidateStage)) details.cancel()
  }
</script>

<Kanban label={t("Candidate pipeline")}
  instructions={t("Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.")}
  class="[--kanban-column-width:max(11rem,calc((100%_-_5.5rem)/6))] [--kanban-list-height:30rem]"
  {value} readOnly={!editable} allowColumnDrag={false}
  canApply={(command) => command.type === "move-cards" && command.move.from.length === 1 && command.move.from[0].columnId !== command.move.to.columnId
    ? true : t("Candidates are ordered by application date within each stage.")}
  onValueChange={moveCard}>
  <StagePicker />
  <KanbanViewport>
    {#each candidateStages as stage (stage.id)}
      <KanbanColumn value={stage.id}>
        <KanbanColumnHeader value={stage.id} class="pe-2 @max-[36.25rem]/kf-kanban:min-h-0 @max-[36.25rem]/kf-kanban:h-0 @max-[36.25rem]/kf-kanban:overflow-hidden @max-[36.25rem]/kf-kanban:py-0">
          <span data-kanban-status-icon="" aria-hidden="true" class="size-1.5 shrink-0 rounded-full" style:background={stageColor[stage.id]}></span>
          <KanbanColumnTitle value={stage.id}>{#snippet render({ props })}<h3 {...props}>{t(stageName(stage.id))}</h3>{/snippet}</KanbanColumnTitle>
          <KanbanColumnCount value={stage.id} class="ms-auto" aria-label={counted(t, value.cardOrder[stage.id].length, "{count} card", "{count} cards")}>
            {#snippet children(state)}
              {@const text = count(state.projected, t.language)}
              <span class="sr-only">{text}</span><Roll {text} class="[mask-image:none]" />
            {/snippet}
          </KanbanColumnCount>
        </KanbanColumnHeader>
        <KanbanColumnBody value={stage.id}>
          <KanbanList value={stage.id} aria-label={fill(t("{stage} cards"), { stage: t(stageName(stage.id)) })}>
            {#each value.cardOrder[stage.id] as id (id)}
              {@const candidate = byId.get(id)}
              {#if candidate}
                {@const job = showJob ? jobTitle.get(candidate.jobId) : undefined}
                <KanbanCard value={candidate.id} class="gap-2">
                  <div class="flex min-w-0 items-start gap-2">
                    <PersonAvatar person={candidate} />
                    <KanbanCardTitle value={candidate.id} class="min-w-0 flex-1">
                      <InlineLink to={candidatePath(candidate.id)} class="text-start whitespace-normal">{candidate.name}</InlineLink>
                    </KanbanCardTitle>
                    {#if editable}<KanbanCardHandle value={candidate.id} aria-label={fill(t("Move {name}"), { name: candidate.name })} class="-mt-0.5 -me-1 shrink-0"><GripVertical {...icon} class="size-3.5" /></KanbanCardHandle>{/if}
                  </div>
                  {#if job}<KanbanCardMeta value={candidate.id} class="-mt-1 truncate">{job}</KanbanCardMeta>{/if}
                  <div class="flex items-center justify-between gap-1.5 text-xs text-muted-foreground">
                    <span class="min-w-0 truncate">{fill(t("Applied {date}"), { date: format().day(candidate.appliedAt) })}</span>
                    {#if editable}<StageMenu {candidate} {move} small />{/if}
                  </div>
                </KanbanCard>
              {/if}
            {/each}
          </KanbanList>
          {#if !value.cardOrder[stage.id].length}<KanbanEmpty>{t("No candidates in this stage")}</KanbanEmpty>{/if}
        </KanbanColumnBody>
        <KanbanDropIndicator value={stage.id} />
      </KanbanColumn>
    {/each}
  </KanbanViewport>
</Kanban>
