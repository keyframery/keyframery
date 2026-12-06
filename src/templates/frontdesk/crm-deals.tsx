"use client"

import { Ellipsis, GripVertical, LayoutGrid, List, Plus } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import {
  Kanban, KanbanCard, KanbanCardHandle, KanbanCardMeta, KanbanCardTitle, KanbanColumn, KanbanColumnBody,
  KanbanColumnHeader, KanbanColumnPicker, KanbanColumnTitle, KanbanEmpty, KanbanList,
  KanbanViewport, useKanban, useKanbanState, type KanbanValue,
} from "@/components/ui/kanban"
import { Menu, MenuContent, MenuTrigger } from "@/components/ui/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

import { DealDetail } from "./crm-deal-detail"
import { DealStageBadge, DealStageMenuItems, useDealStageMove } from "./crm-deal-stage"
import type { Company, Deal, DealStage, Member } from "./data"
import { counted, fill } from "./crm-strings"
import { count, date, day, money, moneyWhole } from "./format"
import { translate, useLanguage, useT } from "./i18n"
import { PipelineColumnCount } from "./kanban-labels"
import { Choice, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, useStore } from "./store"

const dealsPath = "/crm/deals"
const detailPath = (id: string) => `${dealsPath}/${encodeURIComponent(id)}`

export const crmDealsRoutes: RouteDef[] = [
  { pattern: dealsPath, title: "Deals", permission: "crm:read", render: () => <DealsPage /> },
  {
    pattern: `${dealsPath}/:id`, title: "Deal", permission: "crm:read",
    crumbs: () => [{ label: "Deals", to: dealsPath }, { label: "Deal" }],
    render: ({ params }) => <DealDetail key={params.id} id={params.id} />,
  },
]

type DealRow = Deal & { company?: Company; owner?: Member }
type MoveDeal = ReturnType<typeof useDealStageMove>["move"]

function DealsPage() {
  const readerLanguage = useLanguage()
  const { state } = useStore()
  const router = useRouter()
  const t = useT()
  const { move, dialog } = useDealStageMove()
  const table = router.query.get("view") === "table"
  const editable = can(state, "crm:write")
  const deals = React.useMemo<DealRow[]>(() => {
    const companies = new Map(state.companies.map((row) => [row.id, row]))
    const owners = new Map(state.team.map((row) => [row.id, row]))
    return state.deals.map((deal) => ({ ...deal, company: companies.get(deal.companyId), owner: owners.get(deal.ownerId) }))
  }, [state.companies, state.deals, state.team])

  const openStages = new Set(state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
  const open = deals.filter((deal) => openStages.has(deal.stageId))
  // A left-to-right isolate keeps "$470,252" in order inside Arabic text.
  const pipelineValue = `\u2066${moneyWhole(open.reduce((sum, deal) => sum + deal.value, 0), readerLanguage)}\u2069`

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Deals")}
        description={<bdi>{fill(t("{deals} · {amount} in pipeline"), { deals: counted(t, open.length, "{count} open deal", "{count} open deals"), amount: pipelineValue })}</bdi>}
        actions={router.canOpen("/wizards/deal") &&
          <Button variant="primary" render={<a {...linkProps(router, "/wizards/deal")} />}>
            <Plus {...icon} />{t("Create deal")}
          </Button>
        }
      />
      <div className="flex min-w-0 flex-col gap-3">
        <SegmentedControl
          aria-label={t("Deal view")} value={table ? "table" : "pipeline"} className="self-start"
          onValueChange={(view) => { if (view) router.setQuery({ view: view === "table" ? "table" : null }, { replace: false }) }}
        >
          <SegmentedControlItem value="pipeline"><LayoutGrid {...icon} className="size-3.5" />{t("Sales pipeline")}</SegmentedControlItem>
          <SegmentedControlItem value="table"><List {...icon} className="size-3.5" />{t("Table")}</SegmentedControlItem>
        </SegmentedControl>
        {table
          ? <DealsTable deals={deals} stages={state.dealStages} editable={editable} move={move} />
          : <DealPipeline deals={deals} stages={state.dealStages} editable={editable} move={move} />}
      </div>
      {dialog}
    </div>
  )
}

type DealViewProps = { deals: DealRow[]; stages: DealStage[]; editable: boolean; move: MoveDeal }

/** Sizes the columns so the board ends at the bottom of the window: the page header stays put and each column
    scrolls inside. Measured, so it holds for every shell layout, density and the phone's stage picker. */
function useBoardHeight() {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const board = ref.current
    const main = board?.closest("main")
    if (!board || !main) return
    const scroller = main.closest<HTMLElement>("[data-fd-scroll]")
    let frame = 0
    const fit = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const body = board.querySelector("[data-slot=kanban-column-body]")
        const viewport = board.querySelector("[data-slot=kanban-viewport]")
        if (!body || !viewport) return
        const box = body.getBoundingClientRect()
        // Everything under the column list: the column and board padding, the page's bottom padding and the shell's margin.
        const below = viewport.getBoundingClientRect().bottom - box.bottom
          + parseFloat(getComputedStyle(main).paddingBottom)
        const top = box.top + (scroller?.scrollTop ?? window.scrollY)
        const bottom = scroller?.getBoundingClientRect().bottom ?? window.innerHeight
        const height = Math.max(288, Math.floor(bottom - top - below))
        board.style.setProperty("--kanban-list-height", `${height}px`)
      })
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(main)
    window.addEventListener("resize", fit)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("resize", fit)
    }
  }, [])
  return ref
}

function DealPipeline({ deals, stages, editable, move }: DealViewProps) {
  const readerLanguage = useLanguage()
  const t = useT()
  const board = useBoardHeight()
  const { value, dealById, stageTotals } = React.useMemo(() => {
    const columns = Object.fromEntries(stages.map((stage) => [stage.id, { id: stage.id, title: translate(readerLanguage, stage.name) }]))
    const cards: KanbanValue["cards"] = {}
    const cardOrder: KanbanValue["cardOrder"] = Object.fromEntries(stages.map((stage) => [stage.id, []]))
    const stageTotals: Record<string, number> = Object.fromEntries(stages.map((stage) => [stage.id, 0]))
    const ordered = [...deals].sort((a, b) => a.expectedCloseAt.localeCompare(b.expectedCloseAt))
    for (const deal of ordered) {
      if (!cardOrder[deal.stageId]) continue
      cards[deal.id] = { id: deal.id, title: deal.name }
      cardOrder[deal.stageId].push(deal.id)
      stageTotals[deal.stageId] += deal.value
    }
    return {
      value: { columns, cards, cardOrder, columnOrder: stages.map((stage) => stage.id) },
      dealById: new Map(deals.map((deal) => [deal.id, deal])),
      stageTotals,
    }
  }, [deals, readerLanguage, stages])

  return (
    <div ref={board} className="min-w-0 [--kanban-list-height:34rem]">
      <Kanban
        label={t("Sales pipeline")}
        instructions={t("Use the arrow keys to browse. Press Space or Enter to pick up and drop, or Escape to cancel. Use the card menu to move without dragging.")}
        className="[--kanban-column-width:max(10.75rem,calc((100%_-_3.875rem)/6))] [&_[data-slot=kanban-column-body]]:min-h-[var(--kanban-list-height)]"
        value={value}
        readOnly={!editable}
        allowColumnDrag={false}
        canApply={(command) => command.type === "move-cards" &&
          command.move.from.length === 1 && command.move.from[0].columnId !== command.move.to.columnId
          ? true : t("Deals are ordered by close date within each stage.")}
        onValueChange={(_, details) => {
          if (details.command.type !== "move-cards") return
          const { from, to } = details.command.move
          const deal = dealById.get(from[0].cardId)
          const stage = stages.find((row) => row.id === to.columnId)
          if (!deal || !stage || !move(deal, stage)) details.cancel()
        }}
      >
        <PipelinePicker stages={stages} />
        <KanbanViewport>
          {stages.map((stage) => {
            const ids = value.cardOrder[stage.id]
            return (
              <KanbanColumn key={stage.id} value={stage.id}>
                <KanbanColumnHeader value={stage.id} className="min-h-12 flex-col items-start justify-center gap-1 pb-1 pe-2">
                  <div className="flex w-full min-w-0 items-center gap-2">
                    <span data-kanban-status-icon aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: stage.color }} />
                    <KanbanColumnTitle value={stage.id} render={<h2 />} />
                    <PipelineColumnCount value={stage.id} total={ids.length} className="ms-auto" />
                  </div>
                  <bdi className="text-xs font-medium tabular-nums text-muted-foreground">{moneyWhole(stageTotals[stage.id], readerLanguage)}</bdi>
                </KanbanColumnHeader>
                <PipelineColumnBody value={stage.id}>
                  <KanbanList value={stage.id} aria-label={fill(t("{stage} cards"), { stage: translate(readerLanguage, stage.name) })}>
                    {ids.map((id) => (
                      <PipelineCard key={id} deal={dealById.get(id)!} stages={stages} editable={editable} move={move} />
                    ))}
                  </KanbanList>
                  {!ids.length && <KanbanEmpty>{t("No deals in this stage")}</KanbanEmpty>}
                </PipelineColumnBody>
              </KanbanColumn>
            )
          })}
        </KanbanViewport>
      </Kanban>
    </div>
  )
}

function PipelineColumnBody({ value, children }: { value: string; children: React.ReactNode }) {
  const markOverflow = (body: HTMLElement) => {
    body.toggleAttribute("data-overflow-end", body.scrollHeight - body.scrollTop - body.clientHeight > 1)
  }
  const bodyRef = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const observer = new ResizeObserver(() => markOverflow(body))
    observer.observe(body)
    if (body.firstElementChild) observer.observe(body.firstElementChild)
    markOverflow(body)
    return () => observer.disconnect()
  }, [])

  return (
    <KanbanColumnBody ref={bodyRef} value={value} onScroll={(event) => markOverflow(event.currentTarget)}
      className="data-[overflow-end]:[mask-image:linear-gradient(to_bottom,black_calc(100%_-_18px),transparent)]">
      {children}
    </KanbanColumnBody>
  )
}

function PipelinePicker({ stages }: { stages: DealStage[] }) {
  const board = useKanban()
  const t = useT()
  const active = useKanbanState((state) => state.activeColumn)
  return (
    <KanbanColumnPicker>
      <Choice
        label={t("Pipeline stage")}
        value={active || stages[0]?.id || null}
        options={stages.map((stage) => ({ value: stage.id, label: translate(t.language, stage.name) }))}
        onChange={(stage) => board.showColumn(stage)}
      />
    </KanbanColumnPicker>
  )
}

function PipelineCard({ deal, stages, editable, move }: { deal: DealRow } & Omit<DealViewProps, "deals">) {
  const readerLanguage = useLanguage()
  const t = useT()
  return (
    <KanbanCard value={deal.id} className="gap-1.5">
      <div className="flex min-w-0 items-start gap-1">
        <KanbanCardTitle value={deal.id} className="flex-1">
          <InlineLink to={detailPath(deal.id)} className="text-start whitespace-normal">
            {deal.name}
          </InlineLink>
        </KanbanCardTitle>
        {editable && (
          <KanbanCardHandle value={deal.id} aria-label={fill(t("Move {name}"), { name: deal.name })} className="-mt-0.5 -me-1 shrink-0">
            <GripVertical {...icon} className="size-3.5" />
          </KanbanCardHandle>
        )}
      </div>
      {deal.company && !deal.name.startsWith(`${deal.company.name.split(" ")[0]} · `) && (
        <KanbanCardMeta value={deal.id} className="-mt-0.5 truncate">{deal.company.name}</KanbanCardMeta>
      )}
      <div className="flex items-center justify-between gap-1.5">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold tabular-nums"><bdi>{moneyWhole(deal.value, readerLanguage)}</bdi></div>
          <div className="text-xs tabular-nums text-muted-foreground"><bdi>{day(deal.expectedCloseAt, readerLanguage)}</bdi></div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {deal.owner && <span title={deal.owner.name}><PersonAvatar person={deal.owner} /></span>}
          {editable && (
            <Menu>
              <MenuTrigger aria-label={fill(t("Stage actions for {deal}"), { deal: deal.name })} render={<Button variant="ghost" size="icon-sm" className="-me-1 bg-none shadow-none hover:bg-muted" />}>
                <Ellipsis {...icon} />
              </MenuTrigger>
              <MenuContent>
                <DealStageMenuItems deal={deal} stages={stages} move={move} />
              </MenuContent>
            </Menu>
          )}
        </div>
      </div>
    </KanbanCard>
  )
}

function DealsTable({ deals, stages, editable, move }: DealViewProps) {
  const readerLanguage = useLanguage()
  const t = useT()
  const columns = React.useMemo<DataTableColumnDef<DealRow>[]>(() => [
    {
      id: "name", header: t("Deal"), accessor: (deal) => `${deal.name} ${deal.company?.name ?? ""}`,
      sortValue: (deal) => deal.name, hideable: false, searchable: true,
      cell: (deal) => (
        <div className="flex min-w-0 flex-col items-start">
          <InlineLink to={`${detailPath(deal.id)}?view=table`} className="text-start break-words whitespace-normal">{deal.name}</InlineLink>
          <span className="text-xs text-muted-foreground @max-[30rem]/data-table:hidden">{deal.company?.name}</span>
          <span className="hidden @max-[30rem]/data-table:inline-flex">
            <DealStageBadge stage={stages.find((stage) => stage.id === deal.stageId)} />
          </span>
        </div>
      ),
    },
    {
      id: "stage", header: t("Stage"), accessor: (deal) => deal.stageId, hideBelow: "sm",
      sortValue: (deal) => stages.findIndex((stage) => stage.id === deal.stageId),
      filter: { options: stages.map((stage) => ({ value: stage.id, label: translate(t.language, stage.name) })) },
      cell: (deal) => <DealStageBadge stage={stages.find((stage) => stage.id === deal.stageId)} />,
    },
    {
      id: "owner", header: t("Owner"), accessor: (deal) => deal.owner?.name ?? "", searchable: true, hideBelow: "lg",
      cell: (deal) => <span className="flex items-center gap-2"><PersonAvatar person={deal.owner} />{deal.owner?.name ?? t("Unassigned")}</span>,
    },
    {
      id: "expectedCloseAt", header: t("Expected close"), hideBelow: "md",
      cell: (deal) => <span className="whitespace-nowrap tabular-nums text-muted-foreground">{date(deal.expectedCloseAt, readerLanguage)}</span>,
    },
    {
      id: "probability", header: t("Probability"), align: "end", hideBelow: "lg",
      cell: (deal) => <span className="tabular-nums text-muted-foreground">{fill(t("{number}%"), { number: count(deal.probability, readerLanguage) })}</span>,
    },
    {
      id: "value", header: t("Value"), align: "end",
      cell: (deal) => <span className="font-medium whitespace-nowrap tabular-nums">{money(deal.value, readerLanguage)}</span>,
    },
  ], [readerLanguage, stages, t])

  return (
    <DataTable<DealRow>
      data={deals} columns={columns} label={t("Deals")}
      className="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
      selectable={false}
      defaultSort={{ id: "value", direction: "descending" }}
      searchPlaceholder={t("Search deals")}
      emptyTitle={t("No deals match")}
      emptyDescription={t("Try another search or clear the stage filter.")}
      defaultPageSize={10}
      pageSizes={[10, 20, 50]}
      rowActions={editable ? (deal) => <DealStageMenuItems deal={deal} stages={stages} move={move} /> : undefined}
    />
  )
}
