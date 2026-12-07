import { computed } from "vue"

import type { DataTableColumnLabels } from "@/components/keyframery/data-table"

import { fill } from "./format"
import { useLanguage, useT } from "./i18n"
import { tableRowLabels, tableSearchLabels } from "./table-labels"

export { default as DataTableFooter } from "./table/TableFooter.vue"
export { default as DataTableToolbar } from "./table/TableToolbar.vue"
export { default as DataTableFilters } from "./table/TableFilters.vue"

export function useTableColumnLabels() {
  const language = useLanguage()
  const t = useT()
  return computed<DataTableColumnLabels | undefined>(() => language.value === "en" ? undefined : {
    trigger: (column, sort) => fill(t("{column}, {sort}. Column options"), {
      column,
      sort: t(sort === "ascending" ? "Sorted ascending" : sort === "descending" ? "Sorted descending" : "Not sorted"),
    }),
    ascending: t("Asc"),
    descending: t("Desc"),
    hide: t("Hide"),
  })
}

/** The rows' words (checkboxes, row menus, the empty state) in the reader's language. */
export function useTableRowLabels() {
  const t = useT()
  return computed(() => tableRowLabels(t, t.language))
}

/** The search field's words in the reader's language. */
export function useTableSearchLabels() {
  const t = useT()
  return computed(() => tableSearchLabels(t, t.language))
}
