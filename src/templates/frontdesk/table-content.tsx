"use client"

import { Ellipsis, SearchX } from "lucide-react"
import type * as React from "react"
import { type DataTableColumn, textOf, valueOf } from "@/components/core/data-table"
import {
  dataTableBodyMotion, dataTableCellMotion, DataTableContent as DataTableContentPrimitive,
  DataTableEmpty as EmptyPrimitive, DataTableHead as DataTableHeadPrimitive, DataTableRow as DataTableRowPrimitive, useColumnPresence, useDataTable,
} from "@/components/primitives/data-table"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DataTableColumnHeader, type DataTableColumnDef, type DataTableColumnLabels } from "@/components/ui/data-table"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Menu, MenuContent, MenuTrigger } from "@/components/ui/menu"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

import { fill } from "./format"
import { useLanguage, useT } from "./i18n"
import { icon } from "./kit"

// Compose the shared table primitive here so selection, row menus and empty actions can be localized.
const hideBelow = {
  sm: "@max-[30rem]/data-table:hidden",
  md: "@max-[40rem]/data-table:hidden",
  lg: "@max-[52rem]/data-table:hidden",
} as const

const alignment = { start: "text-start", center: "text-center", end: "text-end" } as const

/* A sticky cell takes the card's surface, tinted like its row, so the rows slide under it. */
const stickyCell = cn(
  "@max-[40rem]/data-table:sticky @max-[40rem]/data-table:z-[1] @max-[40rem]/data-table:bg-[var(--data-table-surface,var(--card))]",
  /* Once the rows scroll under it, the last sticky cell gets a hairline edge. */
  "@max-[40rem]/data-table:[[data-scroll-start]_&[data-sticky-edge]]:shadow-[inset_-1px_0_0_var(--border)]",
  /* The row's own translucent tint, layered over the surface, so a sticky cell matches its row exactly. */
  "@max-[40rem]/data-table:[tr:hover>&]:bg-[linear-gradient(color-mix(in_oklab,var(--data-table-accent,var(--foreground))_3%,transparent),color-mix(in_oklab,var(--data-table-accent,var(--foreground))_3%,transparent))]",
  "@max-[40rem]/data-table:[tr[data-selected]>&]:bg-[linear-gradient(color-mix(in_oklab,var(--data-table-accent,var(--foreground))_6%,transparent),color-mix(in_oklab,var(--data-table-accent,var(--foreground))_6%,transparent))]",
)

function columnClass(column: DataTableColumnDef<never>, selectable: boolean) {
  return cn(
    alignment[column.align ?? "start"],
    column.hideBelow && hideBelow[column.hideBelow],
    column.sticky && [stickyCell, selectable ? "@max-[40rem]/data-table:start-10" : "@max-[40rem]/data-table:start-0"],
    column.className,
  )
}

/* Loading bars vary their width row to row, so they read as text, not a grid. */
const barWidths = ["72%", "54%", "64%", "46%", "68%", "58%"]

/** The table in its card: headers, rows (or the loading rows, or the empty state). */
export function DataTableContent({
  rowActions,
  emptyTitle,
  emptyDescription,
  className,
  columnLabels,
}: {
  rowActions?: (row: never) => React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  className?: string
  columnLabels?: DataTableColumnLabels
}) {
  const t = useT()
  return (
    <DataTableContentPrimitive
      className={cn(
        "overflow-hidden rounded-[var(--data-table-radius,14px)] bg-[var(--data-table-surface,var(--card))]",
        "shadow-[0_0_0_1px_var(--data-table-border,rgb(0_0_0/0.07)),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_var(--data-table-border,rgb(255_255_255/0.08))]",
        "[--table-height:var(--data-table-row-height,2.75rem)] [--table-accent:var(--data-table-accent,var(--foreground))]",
        /* On a narrow container the first columns stay put, so the scroll edge needs no fade. */
        "@max-[40rem]/data-table:[&_[data-slot=table-container]]:[mask-image:none]",
        className,
      )}
    >
      {(state) => <ContentTable state={state} rowActions={rowActions as ((row: unknown) => React.ReactNode) | undefined} emptyTitle={emptyTitle ?? t("No results")} emptyDescription={emptyDescription} columnLabels={columnLabels} />}
    </DataTableContentPrimitive>
  )
}

type ContentState = Parameters<Extract<React.ComponentProps<typeof DataTableContentPrimitive>["children"], (state: never) => unknown>>[0]

/** Row action names should read like the record, with no internal status or sort values. */
function recordLabel(row: unknown, fallback: string) {
  if (typeof row !== "object" || !row) return fallback
  const record = row as Record<string, unknown>
  return [record.name, record.title, record.subject, record.number, record.email]
    .find((value): value is string => typeof value === "string" && !!value.trim()) ?? fallback
}

function ContentTable({
  state,
  rowActions,
  emptyTitle,
  emptyDescription,
  columnLabels,
}: {
  state: ContentState
  rowActions?: (row: unknown) => React.ReactNode
  emptyTitle: string
  emptyDescription?: string
  columnLabels?: DataTableColumnLabels
}) {
  const api = useDataTable()
  const t = useT()
  const language = useLanguage()
  const all = state.allColumns as DataTableColumnDef<never>[]
  const { columns, ref } = useColumnPresence(all, state.columns as DataTableColumnDef<never>[])
  const span = columns.length + (state.selectable ? 1 : 0) + (rowActions ? 1 : 0)
  const edge = "first:ps-4 last:pe-4"

  return (
    <Table aria-label={state.label || undefined} ref={ref as React.Ref<HTMLTableElement>}>
      <TableHeader>
        <TableRow>
          {state.selectable ? (
            <TableHead className={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:start-0")}>
              <Checkbox
                aria-label={t("Select every row on this page")}
                data-data-table-select-all=""
                disabled={state.loading || !state.entries.length}
                checked={state.pageSelection === "all" ? true : state.pageSelection === "some" ? "indeterminate" : false}
                onCheckedChange={(_checked: unknown, details: { event?: Event }) => api.togglePage(details.event)}
              />
            </TableHead>
          ) : null}
          {columns.map(({ column, leaving }) => {
            const sortable = column.sortable ?? true
            const hideable = column.hideable ?? true
            const sort = state.sort?.id === column.id ? state.sort.direction : "none"
            return (
              <DataTableHeadPrimitive
                key={column.id}
                value={column.id}
                data-leaving={leaving ? "" : undefined}
                data-sticky-edge={column.sticky ? "" : undefined}
                aria-hidden={leaving ? "true" : undefined}
                render={<TableHead />}
                className={cn(dataTableCellMotion, edge, columnClass(column, state.selectable))}
              >
                <div data-data-table-cell="" className={cn("-mx-1.5 flex items-center px-1.5", column.align === "end" && "justify-end", column.align === "center" && "justify-center")}>
                  <DataTableColumnHeader id={column.id} label={column.header} sort={sort} sortable={sortable} hideable={hideable} align={column.align} labels={columnLabels} />
                </div>
              </DataTableHeadPrimitive>
            )
          })}
          {rowActions ? (
            <TableHead className="w-12 pe-3">
              <span className="sr-only">{t("Actions")}</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody className={dataTableBodyMotion}>
        {state.loading ? (
          Array.from({ length: Math.min(state.pageSize, 12) }, (_, r) => (
            <TableRow key={`loading-${r}`} className="hover:bg-transparent" aria-hidden="true">
              {state.selectable ? (
                <TableCell className="ps-4">
                  <Skeleton className="size-4 rounded-[5px]" />
                </TableCell>
              ) : null}
              {columns.map(({ column }, c) => (
                <TableCell key={column.id} className={cn(edge, columnClass(column, state.selectable))}>
                  <Skeleton className={cn("h-3", column.align === "end" && "ms-auto")} style={{ width: barWidths[(r + c * 2) % barWidths.length] }} />
                </TableCell>
              ))}
              {rowActions ? <TableCell /> : null}
            </TableRow>
          ))
        ) : state.empty ? (
          <TableRow className="hover:bg-transparent">
            <TableCell colSpan={span} className="h-auto p-0 whitespace-normal">
              <DataTableEmpty title={emptyTitle} description={emptyDescription} />
            </TableCell>
          </TableRow>
        ) : (
          state.entries.map((entry) => {
            const label = language === "en" ? api.rowLabel(entry.id) : recordLabel(entry.row, entry.id)
            return (
              <DataTableRowPrimitive key={`${state.epoch}:${entry.id}`} value={entry.id} render={<TableRow />}>
                {state.selectable ? (
                  <TableCell className={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:start-0")}>
                    <Checkbox
                      aria-label={fill(t("Select {row}"), { row: label })}
                      data-data-table-select={entry.id}
                      checked={state.selected.includes(entry.id)}
                      onCheckedChange={(_checked: unknown, details: { event?: Event }) => api.toggleRow(entry.id, details.event)}
                    />
                  </TableCell>
                ) : null}
                {columns.map(({ column, leaving }) => {
                  const value = valueOf(column as DataTableColumn, entry.row)
                  return (
                    <TableCell
                      key={column.id}
                      data-leaving={leaving ? "" : undefined}
                      data-sticky-edge={column.sticky ? "" : undefined}
                      aria-hidden={leaving ? "true" : undefined}
                      className={cn(dataTableCellMotion, edge, columnClass(column, state.selectable))}
                    >
                      <div data-data-table-cell="">{column.cell ? (column.cell as (row: unknown, value: unknown) => React.ReactNode)(entry.row, value) : textOf(value)}</div>
                    </TableCell>
                  )
                })}
                {rowActions ? (
                  <TableCell className="w-12 pe-3 text-end">
                    <Menu>
                      <MenuTrigger
                        data-data-table-row-menu={entry.id}
                        aria-label={fill(t("Actions for {row}"), { row: label })}
                        render={<Button variant="ghost" size="icon-sm" />}
                        className="ms-auto bg-none text-muted-foreground shadow-none dark:bg-none hover:text-foreground data-open:bg-accent data-open:text-foreground dark:shadow-none"
                      >
                        <Ellipsis {...icon} />
                      </MenuTrigger>
                      <MenuContent align="end" className="w-44">
                        {rowActions(entry.row)}
                      </MenuContent>
                    </Menu>
                  </TableCell>
                ) : null}
              </DataTableRowPrimitive>
            )
          })
        )}
      </TableBody>
    </Table>
  )
}

export function DataTableEmpty({ title, description }: { title: string; description?: string }) {
  const api = useDataTable()
  const t = useT()
  return (
    <EmptyPrimitive>
      {({ search, filtered }) => (
        <Empty className="py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon"><SearchX {...icon} className="size-5" /></EmptyMedia>
            <EmptyTitle>{title}</EmptyTitle>
            <EmptyDescription>{description ?? (search.trim()
              ? fill(t("Nothing matches “{query}”."), { query: search.trim() })
              : t("No rows match these filters."))}</EmptyDescription>
          </EmptyHeader>
          {filtered && (
            <EmptyContent>
              <Button size="sm" data-data-table-clear="" onClick={(event) => api.resetFilters(event.nativeEvent)}>{t("Clear filters")}</Button>
            </EmptyContent>
          )}
        </Empty>
      )}
    </EmptyPrimitive>
  )
}
