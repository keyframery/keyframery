<script lang="ts">
  import { Copy } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { FileInput, FileInputDropzone, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { iso } from "./data"
  import type { Discount, DiscountKind } from "./extras"
  import { count, plural } from "./format"
  import { downloadText, icon } from "./kit"
  import { useStore } from "./store.svelte"

  let { open, onClose }: { open: boolean; onClose: () => void } = $props()
  const { actions } = useStore()
  let parsed = $state.raw<{ name: string; list: Discount[]; skipped: string[] } | null>(null)
  let error = $state<string | null>(null)
  const empty: File[] = []

  $effect(() => {
    if (open) {
      parsed = null
      error = null
    }
  })

  async function parseFiles(files: File[]) {
    const file = files[0]
    if (!file) return
    const result = parseCsv(await file.text())
    error = result.list.length ? null : "No discounts found. Check the file against the template."
    parsed = { name: file.name, ...result }
  }

  function importDiscounts() {
    if (!parsed?.list.length) return
    actions.importDiscounts(parsed.list)
    onClose()
  }

  const TEMPLATE = "code,kind,value,minimum,applies_to,starts,ends,limit\r\nSPRING15,percent,15,0,all,2027-03-01,2027-03-31,200\r\nKITCHEN10,amount,10,50,Kitchen,2027-01-10,,\r\n"

  /** A real calendar day written as YYYY-MM-DD: 2026-02-30 and 2026-99-99 are not. */
  function isDay(value: string | undefined): value is string {
    if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
    const time = Date.parse(`${value}T00:00:00Z`)
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value
  }

  /** Reads the CSV the Export button writes. Returns the discounts and a reason for each line it skipped. */
  function parseCsv(text: string): { list: Discount[]; skipped: string[] } {
    const [head, ...lines] = text.trim().split(/\r?\n/)
    const keys = head.split(",").map((k) => k.trim().toLowerCase())
    const list: Discount[] = []
    const skipped: string[] = []
    lines.forEach((line, i) => {
      const cells = Object.fromEntries(line.split(",").map((v, j) => [keys[j], v.trim()]))
      const code = (cells.code ?? "").toUpperCase()
      const kind = cells.kind as DiscountKind
      const value = Number(cells.value)
      if (!/^[A-Z0-9-]{3,20}$/.test(code)) return skipped.push(`Line ${i + 2}: "${cells.code ?? ""}" isn't a code.`)
      if (!["percent", "amount", "shipping"].includes(kind)) return skipped.push(`Line ${i + 2}: kind must be percent, amount or shipping.`)
      if (kind !== "shipping" && !(value > 0)) return skipped.push(`Line ${i + 2}: ${code} needs a value above 0.`)
      if (!isDay(cells.starts)) return skipped.push(`Line ${i + 2}: ${code} needs a start date like 2027-03-01.`)
      if (cells.ends && !isDay(cells.ends)) return skipped.push(`Line ${i + 2}: ${code} needs an end date like 2027-03-31, or none.`)
      if (cells.ends && cells.ends < cells.starts) return skipped.push(`Line ${i + 2}: ${code} ends before it starts.`)
      list.push({
        id: `d${Date.now().toString(36)}${i}`,
        code,
        kind,
        value: kind === "amount" ? Math.round(value * 100) : kind === "percent" ? Math.round(value) : 0,
        minimum: Math.round(Number(cells.minimum || 0) * 100),
        appliesTo: (["Coast", "Walks", "Places", "Kitchen"].includes(cells.applies_to) ? cells.applies_to : "all") as Discount["appliesTo"],
        startsAt: iso(Date.parse(`${cells.starts}T00:00:00Z`)),
        endsAt: cells.ends ? iso(Date.parse(`${cells.ends}T23:59:00Z`)) : undefined,
        limit: cells.limit ? Number(cells.limit) : null,
        used: 0,
        paused: false,
      })
    })
    return { list, skipped }
  }
</script>

<Dialog open={open} onOpenChange={(next) => !next && onClose()}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:500px]">
    <div class="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle>Import discounts</DialogTitle>
        <DialogDescription>
          A CSV with one code per line, in the same columns Export writes. A code that already exists is replaced.
        </DialogDescription>
      </DialogHeader>
      <FileInput
        accept=".csv,text/csv"
        maxSize={1_000_000}
        value={empty}
        onValueChange={parseFiles}
        onReject={() => error = "Choose a CSV file under 1 MB."}
      >
        <FileInputDropzone class="py-6">
          <p class="mb-3 text-[13px] text-muted-foreground">
            {parsed ? `${parsed.name}: ${plural(parsed.list.length, "discount")} ready` : "Drop a CSV file here"}
          </p>
          <FileInputTrigger>Choose a file</FileInputTrigger>
        </FileInputDropzone>
      </FileInput>
      {#if error}
        <p class="text-[12px] text-destructive">{error}</p>
      {/if}
      {#if parsed && parsed.skipped.length > 0}
        <ul class="flex flex-col gap-1 rounded-[10px] bg-muted/70 p-3 text-[12px] text-muted-foreground">
          {#each parsed.skipped.slice(0, 4) as s (s)}
            <li>{s}</li>
          {/each}
          {#if parsed.skipped.length > 4}
            <li>and {parsed.skipped.length - 4} more lines skipped</li>
          {/if}
        </ul>
      {/if}
      <DialogFooter class="sm:justify-between">
        <Button variant="ghost" onclick={() => downloadText("discounts-template.csv", TEMPLATE)}>
          <Copy {...icon} />
          Download the template
        </Button>
        <div class="flex gap-2">
          <DialogClose>Cancel</DialogClose>
          <Button variant="primary" disabled={!parsed?.list.length} onclick={importDiscounts}>
            Import {parsed?.list.length ? count(parsed.list.length) : ""}
          </Button>
        </div>
      </DialogFooter>
    </div>
  </DialogContent>
</Dialog>
