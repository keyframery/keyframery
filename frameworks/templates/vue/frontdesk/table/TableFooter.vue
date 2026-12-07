<script setup lang="ts">
import { useDataTable } from "@/components/keyframery/data-table"
import { parts } from "@/components/keyframery/data-table/parts"
import { Pagination, PaginationEllipsis, PaginationFirst, PaginationItem, PaginationLast, PaginationLink, PaginationList, PaginationNext, PaginationPrevious } from "@/components/keyframery/pagination"
import { Select, SelectContent, SelectItems, SelectTrigger, SelectValue } from "@/components/keyframery/select"

import { count, fill } from "../format"
import { useLanguage, useT } from "../i18n"

defineOptions({ inheritAttrs: false })
defineProps<{ label?: string }>()
const api = useDataTable()
const t = useT()
const language = useLanguage()
const display = (value: number) => count(value, language.value)
const sizes = (values: number[]) => values.map((size) => ({ value: String(size), label: display(size) }))
const setPageSize = (value: string | null) => { if (value) api.setPageSize(Number(value), new Event("change")) }
const setPage = (page: number) => api.setPage(page, new Event("change"))
</script>

<template>
  <parts.Footer class="flex flex-wrap items-center gap-x-6 gap-y-3 px-1 text-[13px] text-muted-foreground tabular-nums" v-slot="{ state }">
    <div class="me-auto @max-[40rem]/data-table:hidden">
      <bdi>{{ state.selectable && state.selectedCount
        ? fill(t("{selected} of {total} selected"), { selected: display(state.selectedCount), total: display(state.total) })
        : fill(t("{total} {records}"), { total: display(state.total), records: label ?? t(state.total === 1 ? "row" : "rows") }) }}</bdi>
    </div>
    <div class="flex items-center gap-2 @max-[30rem]/data-table:hidden">
      <span class="font-medium text-foreground">{{ t("Rows per page") }}</span>
      <Select :items="sizes(state.pageSizes)" :value="String(state.pageSize)" @value-change="setPageSize">
        <SelectTrigger :aria-label="t('Rows per page')" data-data-table-page-size="" class="h-8 w-[4.5rem] [--select-height:2rem]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent><SelectItems :items="sizes(state.pageSizes)" /></SelectContent>
      </Select>
    </div>
    <div class="font-medium text-foreground @max-[40rem]/data-table:me-auto">
      <bdi>{{ fill(t("Page {page} of {total}"), { page: display(state.page), total: display(state.pageCount) }) }}</bdi>
    </div>
    <Pagination :aria-label="t('Pages')" :total="state.total" :page-size="state.pageSize" :page="state.page" @page-change="setPage">
      <PaginationList class="@max-[30rem]/data-table:before:opacity-0! rtl:[&_svg]:-scale-x-100" v-slot="{ state: list }">
        <PaginationItem class="@max-[40rem]/data-table:hidden"><PaginationFirst :aria-label="t('First page')" /></PaginationItem>
        <PaginationItem><PaginationPrevious :aria-label="t('Previous page')" data-data-table-previous="" /></PaginationItem>
        <PaginationItem v-for="item in list.items" :key="item" class="@max-[30rem]/data-table:hidden">
          <PaginationLink v-if="typeof item === 'number'" :page="item" :aria-label="fill(t('Page {page}'), { page: display(item) })">{{ display(item) }}</PaginationLink>
          <PaginationEllipsis v-else />
        </PaginationItem>
        <PaginationItem><PaginationNext :aria-label="t('Next page')" data-data-table-next="" /></PaginationItem>
        <PaginationItem class="@max-[40rem]/data-table:hidden"><PaginationLast :aria-label="t('Last page')" /></PaginationItem>
      </PaginationList>
    </Pagination>
  </parts.Footer>
</template>
