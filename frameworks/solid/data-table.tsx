import { omit } from "solid-js"
import { type JSX, type ComponentProps } from "@solidjs/web"
import { cell } from "./lib/complex"
import { type SpeedProps, Speed } from "./lib/speed"

export * from "./lib/data-table-parts"

/* Styled data table: the animated primitive composed with Keyframery's own components. A toolbar
   (search field, filter chips with counts, Reset, View), a table in a card whose headers sort and
   hide from a small menu, rows with checkboxes and a row menu, an empty state and loading rows at
   the table's own geometry, a footer with "Rows per page", "Page X of Y" and the pages, and a bulk
   bar that rises while rows are selected.

   `DataTable` with no children renders all of it. Pass children to compose the parts yourself
   (`DataTableToolbar`, `DataTableContent`, `DataTableFooter`, `DataTableBulkBar`, …).

   Theming: set these CSS variables on the table or anything around it. Each falls back to the
   theme's own token, so nothing changes until you set one.
     --data-table-surface     the table's card and its sticky cells   (default: --card)
     --data-table-border      the card's hairline                     (default: black 7%, white 8% in dark)
     --data-table-accent      the hover and selected row tint         (default: --foreground)
     --data-table-radius      the card's corners                      (default: 14px)
     --data-table-row-height  each row's height                       (default: 2.75rem)
     --data-table-bar         the bulk bar's surface                  (default: --popover) */

import { ArrowDown, ArrowUp, ChevronsUpDown, Ellipsis, EyeOff, Search, SearchX, Settings2, X } from "./lib/complex-icons"

import { type DataTableColumn, type DataTableOptions, textOf, valueOf } from "../../src/components/core/data-table"
import {
  DataTableBulkBar as DataTableBulkBarPrimitive,
  dataTableBodyMotion,
  dataTableCellMotion,
  DataTableContent as DataTableContentPrimitive,
  DataTableEmpty as DataTableEmptyPrimitive,
  DataTableFilters as DataTableFiltersPrimitive,
  DataTableFooter as DataTableFooterPrimitive,
  DataTableHead as DataTableHeadPrimitive,
  DataTableReset as DataTableResetPrimitive,
  DataTableRoot,
  DataTableRow as DataTableRowPrimitive,
  DataTableSearch as DataTableSearchPrimitive,
  DataTableToolbar as DataTableToolbarPrimitive,
  DataTableView as DataTableViewPrimitive,
  useColumnPresence,
  useDataTable,
} from "./lib/data-table-parts"
import { Roll } from "./badge"
import { Button } from "./button"
import { Checkbox } from "./checkbox"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "./empty"
import { Filter } from "./filter"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "./input-group"
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuItemIndicator,
  MenuSeparator,
  MenuTrigger,
} from "./menu"
import { Pagination, PaginationFirst, PaginationItem, PaginationLast, PaginationLink, PaginationEllipsis, PaginationList, PaginationNext, PaginationPrevious, PaginationRoll } from "./pagination"
import { Select, SelectContent, SelectItem, SelectItemIndicator, SelectItemText, SelectTrigger, SelectValue } from "./select"
import { Skeleton } from "./skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "./table"
import { Toolbar, ToolbarButton, ToolbarSeparator } from "./toolbar"
import { cn } from "./lib/utils"

/* One size and one stroke for every icon in the data table. */
const icon = { size: 16, strokeWidth: 1.75, "aria-hidden": "true" } as const

/* ---------------------------------------------------------------- types */

/** A column, with a Solid cell renderer: `cell: (row, value) => <Badge>{value}</Badge>`. */
type DataTableColumnDef<Row = never> = DataTableColumn<Row, (row: Row, value: unknown) => JSX.Element, JSX.Element> & {
  /** Classes for this column's header and cells. */
  class?: string
}

type DataTableColumnLabels = {
  trigger?: (column: string, sort: "ascending" | "descending" | "none") => string
  ascending?: string
  descending?: string
  hide?: string
}

type DataTableBulkLabels = {
  toolbar?: string
  clear?: string
  selected?: (count: number) => string
}

type DataTableProps<Row> = Omit<DataTableOptions, "data" | "columns" | "getRowId"> &
  SpeedProps &
  Omit<ComponentProps<typeof DataTableRoot>, keyof DataTableOptions | "children"> & {
    data: readonly Row[]
    columns: DataTableColumnDef<Row>[]
    getRowId?: (row: Row, index: number) => string
    /** The search field's placeholder. Defaults to "Search…". */
    searchPlaceholder?: string
    /** The row menu's items (`MenuItem`s). Leave it out for no row menu. */
    rowActions?: (row: Row) => JSX.Element
    /** The bulk bar's actions (`DataTableBulkAction`s), for the selected row ids. */
    bulkActions?: (selected: string[]) => JSX.Element
    /** More controls at the end of the toolbar, before View. */
    toolbar?: JSX.Element
    /** What the empty state says. */
    emptyTitle?: string
    emptyDescription?: string
    /** Your own composition of the parts. Leave it out for the whole screen. */
    children?: JSX.Element
  }

/* ---------------------------------------------------------------- layout helpers */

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
    column.sticky && [stickyCell, selectable ? "@max-[40rem]/data-table:left-10" : "@max-[40rem]/data-table:left-0"],
    column.class,
  )
}

/* ---------------------------------------------------------------- root */

/** The whole list screen from `data` and `columns`, or the parts you compose inside. */
function DataTable<Row>(input: DataTableProps<Row>) {
  const props = omit(input, "speed", "class", "style", "children", "data", "columns", "getRowId", "searchPlaceholder", "rowActions", "bulkActions", "toolbar", "emptyTitle", "emptyDescription")
  return (
    <Speed speed={input.speed}>
      <DataTableRoot
        data={input.data as unknown[]}
        columns={input.columns as DataTableColumn[]}
        getRowId={input.getRowId as DataTableOptions["getRowId"]}
        class={cn("gap-3 text-[13px] text-foreground", typeof input.class === "string" ? input.class : undefined)}
        style={input.style}
        {...props}
      >
        {input.children ?? (
          <>
            <DataTableToolbar searchPlaceholder={input.searchPlaceholder}>{input.toolbar}</DataTableToolbar>
            <DataTableContent rowActions={input.rowActions as ((row: unknown) => JSX.Element) | undefined} emptyTitle={input.emptyTitle} emptyDescription={input.emptyDescription} />
            <DataTableBulkBar>{input.bulkActions ?? null}</DataTableBulkBar>
            <DataTableFooter />
          </>
        )}
      </DataTableRoot>
    </Speed>
  )
}

/* ---------------------------------------------------------------- toolbar */

/** Search, the filter chips, Reset, then anything you pass and View. It wraps on a narrow container. */
function DataTableToolbar(input: { searchPlaceholder?: string; class?: string; children?: JSX.Element }) {
  return (
    <DataTableToolbarPrimitive class={cn("flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]", input.class)}>
      <DataTableSearch placeholder={input.searchPlaceholder} />
      <DataTableFilters />
      <DataTableReset />
      <div class="ms-auto flex items-center gap-2">
        {input.children}
        <DataTableView />
      </div>
    </DataTableToolbarPrimitive>
  )
}

/** The search field, with a clear button while it holds text. */
function DataTableSearch(input: { placeholder?: string; class?: string }) {
  const api = useDataTable()
  return (
    <DataTableSearchPrimitive class={cn("w-[15rem] @max-[40rem]/data-table:w-full", input.class)}>
      {(state) => (
        <InputGroup class="h-[var(--data-table-control,2rem)] min-h-0 [--input-group-height:var(--data-table-control,2rem)]">
          <InputGroupAddon>
            <Search {...icon} />
          </InputGroupAddon>
          <InputGroupInput
            data-data-table-search=""
            aria-label={state.label}
            placeholder={(input.placeholder ?? "Search…")}
            value={state.value}
            disabled={state.disabled}
            onValueChange={(value: string, details: { event?: Event }) => api.setSearch(value, details.event ?? new Event("input"))} />
          {state.value ? (
            <InputGroupAddon align="inline-end">
              <InputGroupButton size="icon-xs" aria-label="Clear search" onClick={(event) => api.clearSearch(event)}>
                <X {...icon} />
              </InputGroupButton>
            </InputGroupAddon>
          ) : null}
        </InputGroup>
      )}
    </DataTableSearchPrimitive>
  )
}

/** A filter chip per filterable column, with the number of rows each value would leave. */
function DataTableFilters(input: { class?: string }) {
  const api = useDataTable()
  return (
    <DataTableFiltersPrimitive class={cn("contents", input.class)}>
      {(state) =>
        state.items.map((item) => (
          <Filter
            data-filter={item.id}
            label={item.title}
            options={item.options.map((o) => ({ value: o.value, label: o.label, count: o.count, icon: o.icon as JSX.Element }))}
            value={item.selected}
            onValueChange={(value: string[]) => api.setFilter(item.id, value, new Event("change"))} />
        ))
      }
    </DataTableFiltersPrimitive>
  )
}

/** Clears the search and every filter. It slides in only while something is filtered. */
function DataTableReset(input: { class?: string; children?: JSX.Element }) {
  const api = useDataTable()
  return (
    <DataTableResetPrimitive class={input.class}>
      <Button variant="ghost" size="sm" data-data-table-reset="" class="h-[var(--data-table-control,2rem)] bg-none shadow-none dark:bg-none dark:shadow-none" onClick={(event) => api.resetFilters(event)}>
        {(input.children ?? "Reset")}
        <X {...icon} />
      </Button>
    </DataTableResetPrimitive>
  )
}

/** "View": a menu of the columns, each with a check while it shows. */
function DataTableView(input: { class?: string; label?: string }) {
  const api = useDataTable()
  return (
    <DataTableViewPrimitive class={input.class}>
      {(state) => (
        <Menu>
          <MenuTrigger data-data-table-view="" class="h-[var(--data-table-control,2rem)] @max-[30rem]/data-table:px-2">
            <Settings2 {...icon} />
            <span class="@max-[30rem]/data-table:sr-only">{(input.label ?? "View")}</span>
          </MenuTrigger>
          <MenuContent align="end" class="w-48">
            <MenuGroup>
              <MenuGroupLabel>Toggle columns</MenuGroupLabel>
              {state.columns.map((column) => (
                <MenuCheckboxItem
                  value={column.id}
                  checked={column.visible}
                  onCheckedChange={(checked: boolean) => (checked ? api.showColumn(column.id, new Event("change")) : api.hideColumn(column.id, new Event("change")))}
                >
                  {column.label}
                  <MenuItemIndicator />
                </MenuCheckboxItem>
              ))}
            </MenuGroup>
          </MenuContent>
        </Menu>
      )}
    </DataTableViewPrimitive>
  )
}

/* ---------------------------------------------------------------- the table */

/** A header that sorts and hides from a small menu: Asc, Desc, Hide. A column that doesn't sort shows its label. */
function DataTableColumnHeader(input: { id: string; label: string; sort: "ascending" | "descending" | "none"; sortable: boolean; hideable: boolean; align?: "start" | "center" | "end"; labels?: DataTableColumnLabels }) {
  const api = useDataTable()
  if (!input.sortable && !input.hideable) return <span class="px-0.5">{input.label}</span>
  const SortIcon = input.sort === "ascending" ? ArrowUp : input.sort === "descending" ? ArrowDown : ChevronsUpDown
  /* For a column whose values end on the right, the icon goes first so the label ends where the numbers end. */
  const sortIcon = (
    <SortIcon
      {...icon}
      class={cn(
        "size-3.5 transition-[opacity,rotate] duration-[calc(280ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none",
        input.sort === "none" && "opacity-45",
      )} />
  )
  return (
    <Menu
      onAction={(value: string) => {
        const event = new Event("select")
        if (value === "asc") api.setSort(input.id, "ascending", event)
        else if (value === "desc") api.setSort(input.id, "descending", event)
        else if (value === "hide") api.hideColumn(input.id, event)
      }}
    >
      <MenuTrigger
        data-data-table-sort={input.id}
        aria-label={input.labels?.trigger?.(input.label, input.sort) ?? `${input.label}, ${input.sort === "none" ? "not sorted" : `sorted ${input.sort}`}. Sort or hide`}
        render={(attrs) => <Button {...attrs} variant="ghost" size="sm" />}
        class={cn(
          "-mx-1.5 h-7 gap-1 bg-none px-1.5 text-[12px] font-medium text-[color:inherit] shadow-none dark:bg-none dark:shadow-none data-open:bg-accent",
        )}
      >
        {input.align === "end" ? (
          <>
            {sortIcon}
            {input.label}
          </>
        ) : (
          <>
            {input.label}
            {sortIcon}
          </>
        )}
      </MenuTrigger>
      <MenuContent align={input.align === "end" ? "end" : "start"} class="w-36">
        {input.sortable ? (
          <>
            <MenuItem value="asc" data-value="asc">
              <MenuItemIcon>
                <ArrowUp {...icon} />
              </MenuItemIcon>
              {input.labels?.ascending ?? "Asc"}
            </MenuItem>
            <MenuItem value="desc" data-value="desc">
              <MenuItemIcon>
                <ArrowDown {...icon} />
              </MenuItemIcon>
              {input.labels?.descending ?? "Desc"}
            </MenuItem>
          </>
        ) : null}
        {input.sortable && input.hideable ? <MenuSeparator /> : null}
        {input.hideable ? (
          <MenuItem value="hide" data-value="hide">
            <MenuItemIcon>
              <EyeOff {...icon} />
            </MenuItemIcon>
            {input.labels?.hide ?? "Hide"}
          </MenuItem>
        ) : null}
      </MenuContent>
    </Menu>
  )
}

/* Loading bars vary their width row to row, so they read as text, not a grid. */
const barWidths = ["72%", "54%", "64%", "46%", "68%", "58%"]

/** The table in its card: headers, rows (or the loading rows, or the empty state). */
function DataTableContent(input: {
  rowActions?: (row: never) => JSX.Element
  emptyTitle?: string
  emptyDescription?: string
  class?: string
  columnLabels?: DataTableColumnLabels
}) {
  return (
    <DataTableContentPrimitive
      class={cn(
        "overflow-hidden rounded-[var(--data-table-radius,14px)] bg-[var(--data-table-surface,var(--card))]",
        "shadow-[0_0_0_1px_var(--data-table-border,rgb(0_0_0/0.07)),0_1px_2px_rgb(0_0_0/0.04)] dark:shadow-[0_0_0_1px_var(--data-table-border,rgb(255_255_255/0.08))]",
        "[--table-height:var(--data-table-row-height,2.75rem)] [--table-accent:var(--data-table-accent,var(--foreground))]",
        /* On a narrow container the first columns stay put, so the scroll edge needs no fade. */
        "@max-[40rem]/data-table:[&_[data-slot=table-container]]:[mask-image:none]",
        input.class,
      )}
    >
      {(state) => <ContentTable state={state} rowActions={input.rowActions as ((row: unknown) => JSX.Element) | undefined} emptyTitle={(input.emptyTitle ?? "No results")} emptyDescription={input.emptyDescription} columnLabels={input.columnLabels} />}
    </DataTableContentPrimitive>
  )
}

type ContentState = Parameters<Extract<ComponentProps<typeof DataTableContentPrimitive>["children"], (state: never) => unknown>>[0]

function ContentTable(input: {
  state: ContentState
  rowActions?: (row: unknown) => JSX.Element
  emptyTitle: string
  emptyDescription?: string
  columnLabels?: DataTableColumnLabels
}) {
  const api = useDataTable()
  const all = () => input.state.allColumns as DataTableColumnDef<never>[]
  const { columns, ref } = useColumnPresence(all, () => input.state.columns as DataTableColumnDef<never>[])
  const span = () => columns().length + (input.state.selectable ? 1 : 0) + (input.rowActions ? 1 : 0)
  const edge = "first:ps-4 last:pe-4"

  return (
    <Table aria-label={input.state.label || undefined} ref={el => { ref.current = el }}>
      <TableHeader>
        <TableRow>
          {input.state.selectable ? (
            <TableHead class={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:left-0")}>
              <Checkbox
                aria-label="Select every row on this page"
                data-data-table-select-all=""
                disabled={input.state.loading || !input.state.entries.length}
                checked={input.state.pageSelection === "all" ? true : input.state.pageSelection === "some" ? "indeterminate" : false}
                onCheckedChange={(_checked: unknown, details: { event?: Event }) => api.togglePage(details.event)} />
            </TableHead>
          ) : null}
          {columns().map(({ column, leaving }) => {
            const sortable = column.sortable ?? true
            const hideable = column.hideable ?? true
            const sort = input.state.sort?.id === column.id ? input.state.sort.direction : "none"
            return (
              <DataTableHeadPrimitive
                value={column.id}
                data-leaving={leaving ? "" : undefined}
                data-sticky-edge={column.sticky ? "" : undefined}
                aria-hidden={leaving ? "true" : undefined}
                render={(attrs) => <TableHead  {...attrs} />}
                class={cn(dataTableCellMotion, edge, columnClass(column, input.state.selectable))}
              >
                <div data-data-table-cell="" class={cn("-mx-1.5 flex items-center px-1.5", column.align === "end" && "justify-end", column.align === "center" && "justify-center")}>
                  <DataTableColumnHeader id={column.id} label={column.header} sort={sort} sortable={sortable} hideable={hideable} align={column.align} labels={input.columnLabels} />
                </div>
              </DataTableHeadPrimitive>
            )
          })}
          {input.rowActions ? (
            <TableHead class="w-12 pe-3">
              <span class="sr-only">Actions</span>
            </TableHead>
          ) : null}
        </TableRow>
      </TableHeader>
      <TableBody class={dataTableBodyMotion}>
        {input.state.loading ? (
          Array.from({ length: Math.min(input.state.pageSize, 12) }, (_, r) => (
            <TableRow class="hover:bg-transparent" aria-hidden="true">
              {input.state.selectable ? (
                <TableCell class="ps-4">
                  <Skeleton class="size-4 rounded-[5px]" />
                </TableCell>
              ) : null}
              {columns().map(({ column }, c) => (
                <TableCell class={cn(edge, columnClass(column, input.state.selectable))}>
                  <Skeleton class={cn("h-3", column.align === "end" && "ms-auto")} style={{ width: barWidths[(r + c * 2) % barWidths.length] }} />
                </TableCell>
              ))}
              {input.rowActions ? <TableCell /> : null}
            </TableRow>
          ))
        ) : input.state.empty ? (
          <TableRow class="hover:bg-transparent">
            <TableCell colspan={span()} class="h-auto p-0 whitespace-normal">
              <DataTableEmpty title={input.emptyTitle} description={input.emptyDescription} />
            </TableCell>
          </TableRow>
        ) : (
          input.state.entries.map((entry) => {
            const label = api.rowLabel(entry.id)
            return (
              <DataTableRowPrimitive value={entry.id} render={(attrs) => <TableRow  {...attrs} />}>
                {input.state.selectable ? (
                  <TableCell class={cn("w-10 ps-4", stickyCell, "@max-[40rem]/data-table:left-0")}>
                    <Checkbox
                      aria-label={`Select ${label}`}
                      data-data-table-select={entry.id}
                      checked={input.state.selected.includes(entry.id)}
                      onCheckedChange={(_checked: unknown, details: { event?: Event }) => api.toggleRow(entry.id, details.event)} />
                  </TableCell>
                ) : null}
                {columns().map(({ column, leaving }) => {
                  const value = valueOf(column as DataTableColumn, entry.row)
                  return (
                    <TableCell
                      data-leaving={leaving ? "" : undefined}
                      data-sticky-edge={column.sticky ? "" : undefined}
                      aria-hidden={leaving ? "true" : undefined}
                      class={cn(dataTableCellMotion, edge, columnClass(column, input.state.selectable))}
                    >
                      <div data-data-table-cell="">{column.cell ? (column.cell as (row: unknown, value: unknown) => JSX.Element)(entry.row, value) : textOf(value)}</div>
                    </TableCell>
                  )
                })}
                {input.rowActions ? (
                  <TableCell class="w-12 pe-3 text-end">
                    <Menu>
                      <MenuTrigger
                        data-data-table-row-menu={entry.id}
                        aria-label={`Actions for ${label}`}
                        render={(attrs) => <Button {...attrs} variant="ghost" size="icon-sm" />}
                        class="ms-auto bg-none text-muted-foreground shadow-none dark:bg-none hover:text-foreground data-open:bg-accent data-open:text-foreground dark:shadow-none"
                      >
                        <Ellipsis {...icon} />
                      </MenuTrigger>
                      <MenuContent align="end" class="w-44">
                        {input.rowActions(entry.row)}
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

/** "No results", with a button that clears the search and the filters. */
function DataTableEmpty(input: { title?: string; description?: string; class?: string }) {
  const api = useDataTable()
  return (
    <DataTableEmptyPrimitive class={input.class}>
      {(state) => (
        <Empty class="py-12">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SearchX {...icon} class="size-5" />
            </EmptyMedia>
            <EmptyTitle>{(input.title ?? "No results")}</EmptyTitle>
            <EmptyDescription>
              {input.description ?? (state.search.trim() ? `Nothing matches “${state.search.trim()}”.` : "No rows match these filters.")}
            </EmptyDescription>
          </EmptyHeader>
          {state.filtered ? (
            <EmptyContent>
              <Button size="sm" data-data-table-clear="" onClick={(event) => api.resetFilters(event)}>
                Clear filters
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      )}
    </DataTableEmptyPrimitive>
  )
}

/* ---------------------------------------------------------------- footer */

/** The selection count, "Rows per page", "Page X of Y" and the pages. First and last leave on a narrow container. */
function DataTableFooter(input: { class?: string; label?: string }) {
  const api = useDataTable()
  return (
    <DataTableFooterPrimitive class={cn("flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums", input.class)}>
      {(state) => (
        <>
          <div class="me-auto @max-[40rem]/data-table:hidden">
            {state.selectable && state.selectedCount ? (
              <>
                <PaginationRoll value={state.selectedCount} /> of {state.total} selected
              </>
            ) : (
              <>
                <PaginationRoll value={state.total} /> {(input.label ?? "rows")}
              </>
            )}
          </div>
          <div class="flex items-center gap-2 @max-[30rem]/data-table:hidden">
            <span class="font-medium text-foreground">Rows per page</span>
            <Select value={String(state.pageSize)} onValueChange={(value: string | null) => value && api.setPageSize(Number(value), new Event("change"))}>
              <SelectTrigger aria-label="Rows per page" data-data-table-page-size="" class="h-8 w-[4.5rem] [--select-height:2rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {state.pageSizes.map((size) => (
                  <SelectItem value={String(size)}>
                    <SelectItemText>{size}</SelectItemText>
                    <SelectItemIndicator />
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div class="font-medium text-foreground @max-[40rem]/data-table:me-auto">
            Page <PaginationRoll value={state.page} /> of {state.pageCount}
          </div>
          <Pagination
            aria-label="Pages"
            total={state.total}
            pageSize={state.pageSize}
            page={state.page}
            onPageChange={(page: number) => api.setPage(page, new Event("change"))}
          >
            <PaginationList class="@max-[30rem]/data-table:before:opacity-0!">
              {({ items }) => (
                <>
                  <PaginationItem class="@max-[40rem]/data-table:hidden">
                    <PaginationFirst />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationPrevious data-data-table-previous="" />
                  </PaginationItem>
                  {items.map((item) => (
                    <PaginationItem class="@max-[30rem]/data-table:hidden">
                      {typeof item === "number" ? <PaginationLink page={item} /> : <PaginationEllipsis />}
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext data-data-table-next="" />
                  </PaginationItem>
                  <PaginationItem class="@max-[40rem]/data-table:hidden">
                    <PaginationLast />
                  </PaginationItem>
                </>
              )}
            </PaginationList>
          </Pagination>
        </>
      )}
    </DataTableFooterPrimitive>
  )
}

/* ---------------------------------------------------------------- bulk bar */

/** Rises from the bottom centre while rows are selected: clear (or Escape), "N selected", then your actions.
    Place it right after `DataTableContent`: it opens a room of its own there while rows are selected. */
function DataTableBulkBar(input: { class?: string; children?: JSX.Element | ((selected: string[]) => JSX.Element); labels?: DataTableBulkLabels }) {
  const api = useDataTable()
  /* While it sinks away the count keeps its last number instead of rolling to 0. */
  const last = cell({ count: 0, selected: [] as string[] })
  return (
    <DataTableBulkBarPrimitive class={input.class}>
      {(state) => {
        if (state.count) last.current = { count: state.count, selected: state.selected }
        const { count, selected } = last.current
        return (
          <Toolbar
            aria-label={input.labels?.toolbar ?? "Selected rows"}
            data-data-table-bulk=""
            class="gap-1 rounded-[14px] bg-[var(--data-table-bar,var(--popover))] p-1.5 whitespace-nowrap"
          >
            <ToolbarButton aria-label={input.labels?.clear ?? "Clear selection (Escape)"} data-data-table-bulk-clear="" onClick={(event) => api.clearSelection(event)}>
              <X {...icon} />
            </ToolbarButton>
            <span class="px-1.5 text-[13px] font-medium text-foreground tabular-nums" aria-live="off">
              {input.labels?.selected ? <bdi>{input.labels.selected(count)}</bdi> : <><Roll text={String(count)} /> selected</>}
            </span>
            {input.children ? <ToolbarSeparator /> : null}
            {typeof input.children === "function" ? input.children(selected) : input.children}
          </Toolbar>
        )
      }}
    </DataTableBulkBarPrimitive>
  )
}

/** One action in the bulk bar: an `icon` and a `label` (the label folds away on a narrow
    container and stays for screen readers). `tone="destructive"` for one that removes. */
function DataTableBulkAction(input: ComponentProps<typeof ToolbarButton> & { tone?: "destructive"; icon?: JSX.Element; label?: string }) {
  const props = omit(input, "tone", "icon", "label", "class", "children")
  return (
    <ToolbarButton
      title={input.label}
      class={cn(
        /* Ordinary actions in full ink, their icon a step quieter; only a destructive one is red. */
        "px-2 text-foreground not-data-disabled:hover:text-foreground [&_svg]:size-4 [&_svg]:text-muted-foreground",
        input.tone === "destructive" && "text-destructive not-data-disabled:hover:text-destructive data-kf-toolbar-hl:text-destructive [&_svg]:text-destructive",
        typeof input.class === "string" ? input.class : undefined,
      )}
      {...props}
    >
      {input.children ?? (
        <>
          {input.icon}
          <span class="@max-[34rem]/data-table:sr-only">{input.label}</span>
        </>
      )}
    </ToolbarButton>
  )
}

export {
  DataTable,
  DataTableBulkAction,
  DataTableBulkBar,
  type DataTableBulkLabels,
  DataTableColumnHeader,
  type DataTableColumnDef,
  type DataTableColumnLabels,
  DataTableContent,
  DataTableEmpty,
  DataTableFilters,
  DataTableFooter,
  type DataTableProps,
  DataTableReset,
  DataTableSearch,
  DataTableToolbar,
  DataTableView,
}
