<script lang="ts">
  import { Download } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

  import { useDashboardFormat, type ReportRow } from "./dashboard-widgets"
  import { useT } from "./i18n"
  import { csvCell, downloadText, icon, PageHeader } from "./kit"
  import { useRouter } from "./router.svelte"
  import { can, range, toaster, useStore, type Period } from "./store.svelte"

  let { title, period, report, name }: { title: string; period: Period; report: () => ReportRow[]; name: string } = $props()
  const router = useRouter()
  const store = useStore()
  const t = useT()
  const getFormat = useDashboardFormat()
  let format = $derived(getFormat())
  let bounds = $derived(range(period))
  const periods = [7, 30, 90] as const
  const labels = { 7: "7 days", 30: "30 days", 90: "90 days" } as const

  function exportCsv() {
    const rows = [["Section", "Metric", "Item", "Value", "Unit"], ...report()]
    const filename = `larkspur-${name}-${period}d.csv`
    downloadText(filename, rows.map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n")
    toaster.success(t("Report exported"), { description: filename })
  }
</script>

<PageHeader {title} description={`${format.day(bounds[0])} – ${format.date(bounds[1] - 1)}`}>
  {#snippet actions()}
    <SegmentedControl aria-label={t("Reporting period")} value={String(period)} onValueChange={(value) => { if (value) router.setQuery({ period: value }, { replace: false }) }}>
      {#each periods as value (value)}
        <SegmentedControlItem value={String(value)}>{t(labels[value])}</SegmentedControlItem>
      {/each}
    </SegmentedControl>
    {#if can(store.state, "export:read")}
      <Button aria-label={t("Export dashboard as CSV")} onclick={exportCsv}><Download {...icon} />{t("Export")}</Button>
    {/if}
  {/snippet}
</PageHeader>
