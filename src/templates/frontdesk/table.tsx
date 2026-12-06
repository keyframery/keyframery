"use client"

import { CirclePlus, Search, Settings2, X } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"

import { DataTableFilters as FiltersPrimitive, DataTableSearch as SearchPrimitive, DataTableFooter as Footer, DataTableToolbar as Toolbar, DataTableView as View, useDataTable } from "@/components/primitives/data-table"
import { DataTable as Table, DataTableBulkBar as BulkBar, DataTableFilters, DataTableReset, type DataTableProps } from "@/components/ui/data-table"
import { FilterValues as ValuesPrimitive } from "@/components/primitives/filter"
import { Filter, FilterClear, FilterContent, FilterEmpty, FilterInput, FilterList, FilterOption, FilterSeparator, FilterTrigger } from "@/components/ui/filter"
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group"
import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItemIndicator, MenuTrigger } from "@/components/ui/menu"
import { Pagination, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationLast, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from "@/components/ui/pagination"
import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

import { fill } from "./crm-strings"
import { count } from "./format"
import { useLanguage, useListAnnouncement, useT } from "./i18n"
import { icon } from "./kit"
import { DataTableContent as Content } from "./table-content"

export function DataTable<Row>({ children, searchPlaceholder, rowActions, bulkActions, toolbar, emptyTitle, emptyDescription, ...props }: DataTableProps<Row>) {
  const t = useT()
  return (
    <Table<Row> {...props}>
      {children ?? <>
        <DataTableToolbar searchPlaceholder={searchPlaceholder}>{toolbar}</DataTableToolbar>
        <DataTableContent rowActions={rowActions} emptyTitle={emptyTitle ?? t("No results")} emptyDescription={emptyDescription ?? t("No rows match these filters.")} />
        <DataTableBulkBar>{bulkActions ? (selected) => bulkActions(selected) : null}</DataTableBulkBar>
        <DataTableFooter />
      </>}
    </Table>
  )
}

export function DataTableContent(props: ComponentProps<typeof Content>) {
  const t = useT()
  const language = useLanguage()
  return <Content columnLabels={language === "en" ? undefined : {
    trigger: (column, sort) => fill(t("{column}, {sort}. Column options"), {
      column,
      sort: t(sort === "ascending" ? "Sorted ascending" : sort === "descending" ? "Sorted descending" : "Not sorted"),
    }),
    ascending: t("Asc"),
    descending: t("Desc"),
    hide: t("Hide"),
  }} {...props} />
}

export function DataTableBulkBar(props: ComponentProps<typeof BulkBar>) {
  const t = useT()
  const language = useLanguage()
  return <BulkBar labels={language === "en" ? undefined : {
    toolbar: t("Selected rows"),
    clear: t("Clear selection (Escape)"),
    selected: (total) => fill(t(total === 1 ? "{count} row selected" : "{count} rows selected"), { count: count(total, language) }),
  }} {...props} />
}

export function DataTableToolbar({ searchPlaceholder, children, showView = true }: { searchPlaceholder?: string; children?: ReactNode; showView?: boolean }) {
  const t = useT()
  const api = useDataTable()
  const language = useLanguage()
  return (
    <Toolbar className="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
      <SearchPrimitive className="w-[15rem] @max-[40rem]/data-table:w-full">
        {(state) => (
          <InputGroup className="h-[var(--data-table-control,2rem)] min-h-0 [--input-group-height:var(--data-table-control,2rem)]">
            <InputGroupAddon><Search {...icon} /></InputGroupAddon>
            <InputGroupInput
              data-data-table-search=""
              aria-label={language === "en" ? state.label : t("Search")}
              placeholder={searchPlaceholder ?? t("Search…")}
              value={state.value}
              disabled={state.disabled}
              onValueChange={(value: string, details: { event?: Event }) => api.setSearch(value, details.event ?? new Event("input"))}
            />
            {state.value && (
              <InputGroupAddon align="inline-end">
                <InputGroupButton size="icon-xs" aria-label={t("Clear search")} onClick={(event) => api.clearSearch(event.nativeEvent)}>
                  <X {...icon} />
                </InputGroupButton>
              </InputGroupAddon>
            )}
          </InputGroup>
        )}
      </SearchPrimitive>
      {language === "en" ? <DataTableFilters /> : <LocalizedTableFilters />}
      <DataTableReset>{t("Reset")}</DataTableReset>
      <div className="ms-auto flex items-center gap-2">
        {children}
        {showView && <View>
          {(state) => (
            <Menu>
              <MenuTrigger data-data-table-view="" className="h-[var(--data-table-control,2rem)] @max-[30rem]/data-table:px-2">
                <Settings2 {...icon} />
                <span className="@max-[30rem]/data-table:sr-only">{t("View")}</span>
              </MenuTrigger>
              <MenuContent align="end" className="w-48">
                <MenuGroup>
                  <MenuGroupLabel>{t("Toggle columns")}</MenuGroupLabel>
                  {state.columns.map((column) => (
                    <MenuCheckboxItem key={column.id} value={column.id} checked={column.visible}
                      onCheckedChange={(checked: boolean) => {
                        const event = new Event("change")
                        if (checked) api.showColumn(column.id, event)
                        else api.hideColumn(column.id, event)
                      }}>
                      {column.label}
                      <MenuItemIndicator />
                    </MenuCheckboxItem>
                  ))}
                </MenuGroup>
              </MenuContent>
            </Menu>
          )}
        </View>}
      </div>
    </Toolbar>
  )
}

function LocalizedTableFilters() {
  const api = useDataTable()
  const announcement = useListAnnouncement()
  const language = useLanguage()
  const t = useT()
  return (
    <FiltersPrimitive className="contents">
      {({ items }) => items.map((item) => (
        <Filter key={item.id} data-filter={item.id} label={item.title} options={item.options.map((option) => ({ ...option, icon: option.icon as ReactNode }))}
          value={item.selected} comboboxProps={{ announcement }}
          onValueChange={(value: string[]) => api.setFilter(item.id, value, new Event("change"))}>
          <FilterTrigger>
            <CirclePlus {...icon} />
            {item.title}
            <ValuesPrimitive className="inline-flex items-center gap-1">
              {({ count: selected, chosen }) => selected > 0 && (
                <span className="ms-1 border-s border-border ps-2 text-xs">
                  {selected > 2 ? fill(t("{count} selected"), { count: count(selected, language) }) : chosen.join(", ")}
                </span>
              )}
            </ValuesPrimitive>
          </FilterTrigger>
          <FilterContent>
            <FilterInput aria-label={item.title} placeholder={item.title} />
            <FilterEmpty>{t("No results")}</FilterEmpty>
            <FilterList>
              {item.options.map((option) => (
                <FilterOption key={option.value} data-value={option.value} value={option.value}
                  label={option.label} icon={option.icon as ReactNode}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate">{option.label}</span>
                    <span className="tabular-nums text-muted-foreground">{count(option.count, language)}</span>
                  </span>
                </FilterOption>
              ))}
              <FilterSeparator className="hidden has-[+[data-slot=combobox-item]]:block" />
              <FilterClear>{t("Clear filter")}</FilterClear>
            </FilterList>
          </FilterContent>
        </Filter>
      ))}
    </FiltersPrimitive>
  )
}

export function DataTableFooter({ className, label }: { className?: string; label?: string }) {
  const api = useDataTable()
  const t = useT()
  const language = useLanguage()
  const announcement = useListAnnouncement()
  const display = (value: number) => count(value, language)
  return (
    <Footer className={cn("flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums", className)}>
      {(state) => (
        <>
          <div className="me-auto @max-[40rem]/data-table:hidden">
            <bdi>{state.selectable && state.selectedCount
              ? fill(t("{selected} of {total} selected"), { selected: display(state.selectedCount), total: display(state.total) })
              : fill(t("{total} {records}"), {
                total: display(state.total),
                records: label ?? t(state.total === 1 ? "row" : "rows"),
              })}</bdi>
          </div>
          <div className="flex items-center gap-2 @max-[30rem]/data-table:hidden">
            <span className="font-medium text-foreground">{t("Rows per page")}</span>
            <Select
              announcement={announcement}
              items={state.pageSizes.map((size) => ({ value: String(size), label: display(size) }))}
              value={String(state.pageSize)}
              onValueChange={(value: string | null) => { if (value) api.setPageSize(Number(value), new Event("change")) }}
            >
              <SelectTrigger aria-label={t("Rows per page")} data-data-table-page-size="" className="h-8 w-[4.5rem] [--select-height:2rem]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent><SelectItems items={state.pageSizes.map((size) => ({ value: String(size), label: display(size) }))} /></SelectContent>
            </Select>
          </div>
          <div className="font-medium text-foreground @max-[40rem]/data-table:me-auto">
            <bdi>{fill(t("Page {page} of {total}"), { page: display(state.page), total: display(state.pageCount) })}</bdi>
          </div>
          <Pagination aria-label={t("Pages")} total={state.total} pageSize={state.pageSize} page={state.page}
            onPageChange={(page: number) => api.setPage(page, new Event("change"))}>
            <PaginationList className="@max-[30rem]/data-table:before:opacity-0! rtl:[&_svg]:-scale-x-100">
              {({ items }) => (
                <>
                  <PaginationItem className="@max-[40rem]/data-table:hidden"><PaginationFirst aria-label={t("First page")} /></PaginationItem>
                  <PaginationItem><PaginationPrevious aria-label={t("Previous page")} data-data-table-previous="" /></PaginationItem>
                  {items.map((item) => (
                    <PaginationItem key={item} className="@max-[30rem]/data-table:hidden">
                      {typeof item === "number"
                        ? <PaginationLink page={item} aria-label={fill(t("Page {page}"), { page: display(item) })}>{display(item)}</PaginationLink>
                        : <PaginationEllipsis />}
                    </PaginationItem>
                  ))}
                  <PaginationItem><PaginationNext aria-label={t("Next page")} data-data-table-next="" /></PaginationItem>
                  <PaginationItem className="@max-[40rem]/data-table:hidden"><PaginationLast aria-label={t("Last page")} /></PaginationItem>
                </>
              )}
            </PaginationList>
          </Pagination>
        </>
      )}
    </Footer>
  )
}
