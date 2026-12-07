<script lang="ts">
  import {
    Kanban, KanbanColumn, KanbanColumnBody, KanbanColumnCount, KanbanColumnHeader, KanbanColumnTitle, KanbanEmpty,
    KanbanList, KanbanViewport, type KanbanChangeDetails, type KanbanValue,
  } from "$lib/components/keyframery/kanban"

  import DealCard from "./crm-deal-card.svelte"
  import DealColumnPicker from "./crm-deal-column-picker.svelte"
  import type { DealRow } from "./crm-deal-paths"
  import type { MoveDeal } from "./crm-deal-stage.svelte"
  import type { DealStage } from "./data"
  import { Roll } from "$lib/components/keyframery/badge"
  import { fill } from "./crm-strings"
  import { count, counted, moneyWhole } from "./format"
  import { translate, useLanguage, useT } from "./i18n"

  let { deals, stages, editable, move }: { deals: DealRow[]; stages: DealStage[]; editable: boolean; move: MoveDeal } = $props()
  const language = useLanguage()
  const t = useT()
  let board = $state<HTMLDivElement>()
  let byId = $derived(new Map(deals.map((deal) => [deal.id, deal])))
  let projection = $derived.by(() => {
    const columns = Object.fromEntries(stages.map((stage) => [stage.id, { id: stage.id, title: translate(language(), stage.name) }]))
    const cards: KanbanValue["cards"] = {}
    const cardOrder: KanbanValue["cardOrder"] = Object.fromEntries(stages.map((stage) => [stage.id, []]))
    const stageTotals: Record<string, number> = Object.fromEntries(stages.map((stage) => [stage.id, 0]))
    for (const deal of [...deals].sort((a, b) => a.expectedCloseAt.localeCompare(b.expectedCloseAt))) {
      if (!cardOrder[deal.stageId]) continue
      cards[deal.id] = { id: deal.id, title: deal.name }
      cardOrder[deal.stageId].push(deal.id)
      stageTotals[deal.stageId] += deal.value
    }
    return { value: { columns, cards, cardOrder, columnOrder: stages.map((stage) => stage.id) }, stageTotals }
  })

  $effect(() => {
    const node = board
    const main = node?.closest("main")
    if (!node || !main) return
    const scroller = main.closest<HTMLElement>("[data-fd-scroll]")
    let frame = 0
    const mark = (body: HTMLElement) => {
      body.toggleAttribute("data-overflow-end", body.scrollHeight - body.scrollTop - body.clientHeight > 1)
    }
    const fit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const bodies = node.querySelectorAll<HTMLElement>("[data-slot=kanban-column-body]")
        const viewport = node.querySelector("[data-slot=kanban-viewport]")
        const body = bodies[0]
        if (!body || !viewport) return
        const box = body.getBoundingClientRect()
        const below = viewport.getBoundingClientRect().bottom - box.bottom + parseFloat(getComputedStyle(main).paddingBottom)
        const top = box.top + (scroller?.scrollTop ?? window.scrollY)
        const bottom = scroller?.getBoundingClientRect().bottom ?? window.innerHeight
        node.style.setProperty("--kanban-list-height", `${Math.max(288, Math.floor(bottom - top - below))}px`)
        bodies.forEach(mark)
      })
    }
    const scroll = ({ target }: Event) => {
      if (target instanceof HTMLElement && target.matches("[data-slot=kanban-column-body]")) mark(target)
    }
    const observer = new ResizeObserver(fit)
    observer.observe(main)
    node.querySelectorAll("[data-slot=kanban-list]").forEach((list) => observer.observe(list))
    node.addEventListener("scroll", scroll, true)
    window.addEventListener("resize", fit)
    fit()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      node.removeEventListener("scroll", scroll, true)
      window.removeEventListener("resize", fit)
    }
  })

  function moveCard(_: KanbanValue, details: KanbanChangeDetails) {
    if (details.command.type !== "move-cards") return
    const { from, to } = details.command.move
    const deal = from.length && byId.get(from[0].cardId)
    const stage = stages.find((row) => row.id === to.columnId)
    if (!deal || !stage || !move(deal, stage)) details.cancel()
  }
</script>

<div bind:this={board} class="min-w-0 [--kanban-list-height:34rem]">
  <Kanban label={t("Sales pipeline")}
    instructions={t("Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.")}
    class="[--kanban-column-width:max(10.75rem,calc((100%_-_3.875rem)/6))] [&_[data-slot=kanban-column-body]]:min-h-[var(--kanban-list-height)]"
    value={projection.value} readOnly={!editable} allowColumnDrag={false}
    canApply={(command) => command.type === "move-cards" && command.move.from.length === 1 && command.move.from[0].columnId !== command.move.to.columnId
      ? true : t("Deals are ordered by close date within each stage.")}
    onValueChange={moveCard}>
    <DealColumnPicker {stages} />
    <KanbanViewport>
      {#each stages as stage (stage.id)}
        {@const ids = projection.value.cardOrder[stage.id]}
        <KanbanColumn value={stage.id}>
          <KanbanColumnHeader value={stage.id} class="min-h-12 flex-col items-start justify-center gap-1 pb-1 pe-2">
            <div class="flex w-full min-w-0 items-center gap-2">
              <span data-kanban-status-icon="" aria-hidden="true" class="size-1.5 shrink-0 rounded-full" style:background={stage.color}></span>
              <KanbanColumnTitle value={stage.id}>
                {#snippet render({ props })}<h2 {...props}>{translate(language(), stage.name)}</h2>{/snippet}
              </KanbanColumnTitle>
              <KanbanColumnCount value={stage.id} class="ms-auto" aria-label={counted(t, ids.length, "{count} card", "{count} cards")}>
                {#snippet children(state)}
                  {@const text = count(state.projected, language())}
                  <span class="sr-only">{text}</span><Roll {text} class="[mask-image:none]" />
                {/snippet}
              </KanbanColumnCount>
            </div>
            <bdi class="text-xs font-medium tabular-nums text-muted-foreground">{moneyWhole(projection.stageTotals[stage.id], language())}</bdi>
          </KanbanColumnHeader>
          <KanbanColumnBody value={stage.id} class="data-[overflow-end]:[mask-image:linear-gradient(to_bottom,black_calc(100%_-_18px),transparent)]">
            <KanbanList value={stage.id} aria-label={fill(t("{stage} cards"), { stage: translate(language(), stage.name) })}>
              {#each ids as id (id)}
                {@const deal = byId.get(id)}
                {#if deal}<DealCard {deal} {stages} {editable} {move} />{/if}
              {/each}
            </KanbanList>
            {#if !ids.length}<KanbanEmpty>{t("No deals in this stage")}</KanbanEmpty>{/if}
          </KanbanColumnBody>
        </KanbanColumn>
      {/each}
    </KanbanViewport>
  </Kanban>
</div>
