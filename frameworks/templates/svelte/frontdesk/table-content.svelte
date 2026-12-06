<script lang="ts" generics="Row">
  import type { Snippet } from "svelte"
  import { DataTableContent, type DataTableContentProps, type DataTableColumnLabels } from "$lib/components/keyframery/data-table"

  import { fill } from "./format"
  import { useLanguage, useT } from "./i18n"

  let { rowActions, emptyTitle, emptyDescription, ...props }: Omit<DataTableContentProps, "rowActions"> & {
    rowActions?: Snippet<[Row]>
  } = $props()
  const t = useT()
  const language = useLanguage()
  const columnLabels: DataTableColumnLabels = {
    trigger: (column, sort) => fill(t("{column}, {sort}. Column options"), {
      column,
      sort: t(sort === "ascending" ? "Sorted ascending" : sort === "descending" ? "Sorted descending" : "Not sorted"),
    }),
    get ascending() { return t("Asc") },
    get descending() { return t("Desc") },
    get hide() { return t("Hide") },
  }
</script>

<DataTableContent columnLabels={language() === "en" ? undefined : columnLabels} {...props}
  rowActions={rowActions as Snippet<[unknown]> | undefined}
  emptyTitle={emptyTitle ?? t("No results")} emptyDescription={emptyDescription ?? t("No rows match these filters.")} />
