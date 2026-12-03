<script lang="ts">
  import { Download, FileUp, Pause, Play, Plus, Trash2 } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { DataTable, DataTableBulkAction, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { MenuItem, MenuSeparator } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"
  import type { Discount } from "./extras"
  import { count, day, plural } from "./format"
  import { downloadText, icon as iconProps, linkLook, pageStack, PageHeader } from "./kit"
  import { toaster, useStore } from "./store.svelte"
  import DiscountSheet from "./discount-sheet.svelte"
  import DeleteDialog from "./discount-delete-dialog.svelte"
  import ImportDialog from "./discount-import-dialog.svelte"
  import { describe, STATUS_BADGE, statusOf, type Row, type Status } from "./discount-format"

  const store = useStore()
  const { actions } = store
  let currentState = $derived(store.state)
  let selected = $state.raw<string[]>([])
  let editing = $state.raw<Discount | "new" | null>(null)
  let deleting = $state.raw<string[] | null>(null)
  let importing = $state(false)

  let rows: Row[] = $derived.by(() => {
      const fromOrders = new Map<string, number>()
      for (const o of currentState.orders) if (o.discountCode && o.status !== "cancelled") fromOrders.set(o.discountCode, (fromOrders.get(o.discountCode) ?? 0) + 1)
      return currentState.discounts.map((d) => {
        const uses = d.used + (fromOrders.get(d.code) ?? 0)
        return { ...d, uses, status: statusOf(d, uses), summary: describe(d) }
      })
    })

  const columns: DataTableColumnDef<Row>[] = [
    {
      id: "code",
      header: "Code",
      searchable: true,
      hideable: false,
      sticky: true,
      cell: codeCell,
    },
    {
      id: "status",
      header: "Status",
      filter: { options: (["Active", "Scheduled", "Paused", "Expired", "Used up"] as Status[]).map((value) => ({ value })) },
      cell: statusCell,
    },
    { id: "summary", header: "Discount", searchable: true, cell: summaryCell },
    {
      id: "uses",
      header: "Used",
      align: "end",
      accessor: (d) => d.uses,
      cell: usesCell,
    },
    {
      id: "dates",
      header: "Runs",
      accessor: (d) => d.startsAt,
      hideBelow: "md",
      cell: datesCell,
    },
  ]

  function exportCsv() {
    const header = ["code", "kind", "value", "minimum", "applies_to", "starts", "ends", "limit"]
    const lines = currentState.discounts.map((d) => [d.code, d.kind, d.kind === "amount" ? (d.value / 100).toFixed(2) : d.value, (d.minimum / 100).toFixed(2), d.appliesTo, d.startsAt.slice(0, 10), d.endsAt?.slice(0, 10) ?? "", d.limit ?? ""].join(","))
    downloadText("discounts.csv", [header.join(","), ...lines].join("\r\n") + "\r\n")
    toaster.success(`Exported ${plural(currentState.discounts.length, "discount")}`, { description: "discounts.csv" })
  }
  let active = $derived(rows.filter((r) => r.status === "Active").length)

  function setPaused(ids: string[], paused: boolean) {
    for (const id of ids) actions.setDiscountPaused(id, paused)
    selected = []
  }

  function copyCode(code: string) {
    void navigator.clipboard?.writeText(code)
    toaster.success("Copied " + code)
  }
</script>

{#snippet codeCell(d: Row)}
  <Button
    variant="ghost"
    size="sm"
    class={cn(linkLook, "font-mono text-[12.5px] tracking-wide")}
    onclick={() => editing = d}
    aria-label={`Edit ${d.code}`}
  >
    {d.code}
  </Button>
{/snippet}

{#snippet statusCell(d: Row)}
  <Badge variant={STATUS_BADGE[d.status]}>{d.status}</Badge>
{/snippet}

{#snippet summaryCell(d: Row)}
  <span class="text-muted-foreground">{d.summary}</span>
{/snippet}

{#snippet usesCell(d: Row)}
  <span class="tabular-nums">
    {count(d.uses)}
    {#if d.limit !== null}
      <span class="text-muted-foreground">of {count(d.limit)}</span>
    {/if}
  </span>
{/snippet}

{#snippet datesCell(d: Row)}
  <span class="text-muted-foreground tabular-nums">{day(d.startsAt)}{d.endsAt ? ` to ${day(d.endsAt)}` : ", no end"}</span>
{/snippet}

<div class={pageStack}>
  <PageHeader title="Discounts" description={`${plural(active, "code")} running now · ${plural(rows.length - active, "other")}`}>
    {#snippet actions()}
      <Button onclick={() => importing = true}>
        <FileUp {...iconProps} />
        Import
      </Button>
      <Button onclick={exportCsv}>
        <Download {...iconProps} />
        Export
      </Button>
      <Button variant="primary" onclick={() => editing = "new"}>
        <Plus {...iconProps} />
        Create discount
      </Button>
    {/snippet}
  </PageHeader>
  <DataTable
    label="Discounts"
    data={rows}
    columns={columns}
    getRowId={(d) => d.id}
    selectable
    selected={selected}
    onSelectedChange={(next) => selected = next}
    defaultPageSize={20}
    pageSizes={[10, 20, 50]}
    searchPlaceholder="Search codes"
    emptyTitle="No discounts match"
    emptyDescription="Try another code, or clear the filters."
  >
    {#snippet rowActions(d)}
      <MenuItem value="edit" onSelect={() => editing = d}>Edit</MenuItem>
      <MenuItem value="copy" onSelect={() => copyCode(d.code)}>Copy code</MenuItem>
      <MenuItem value="pause" onSelect={() => actions.setDiscountPaused(d.id, !d.paused)}>{d.paused ? "Switch back on" : "Pause"}</MenuItem>
      <MenuSeparator />
      <MenuItem value="delete" destructive onSelect={() => deleting = [d.id]}>Delete</MenuItem>
    {/snippet}
    {#snippet bulkActions(ids)}
      <DataTableBulkAction label="Pause" onclick={() => setPaused(ids, true)}>
        {#snippet icon()}
          <Pause {...iconProps} />
        {/snippet}
      </DataTableBulkAction>
      <DataTableBulkAction label="Switch on" onclick={() => setPaused(ids, false)}>
        {#snippet icon()}
          <Play {...iconProps} />
        {/snippet}
      </DataTableBulkAction>
      <DataTableBulkAction tone="destructive" label="Delete" onclick={() => deleting = ids}>
        {#snippet icon()}
          <Trash2 {...iconProps} />
        {/snippet}
      </DataTableBulkAction>
    {/snippet}
  </DataTable>
  <DiscountSheet discount={editing} onClose={() => editing = null} />
  <DeleteDialog
    ids={deleting}
    onClose={(done) => {
      deleting = null
      if (done) selected = []
    }}
  />
  <ImportDialog open={importing} onClose={() => importing = false} />
</div>
