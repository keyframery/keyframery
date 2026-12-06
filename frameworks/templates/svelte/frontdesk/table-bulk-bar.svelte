<script lang="ts">
  import { DataTableBulkBar, type DataTableBulkBarProps, type DataTableBulkLabels } from "$lib/components/keyframery/data-table"

  import { count, fill } from "./format"
  import { useLanguage, useT } from "./i18n"

  let props: DataTableBulkBarProps = $props()
  const t = useT()
  const language = useLanguage()
  const labels: DataTableBulkLabels = {
    get toolbar() { return t("Selected rows") },
    get clear() { return t("Clear selection (Escape)") },
    selected: (total) => fill(t(total === 1 ? "{count} row selected" : "{count} rows selected"), { count: count(total, language()) }),
  }
</script>

<DataTableBulkBar labels={language() === "en" ? undefined : labels} {...props} />
