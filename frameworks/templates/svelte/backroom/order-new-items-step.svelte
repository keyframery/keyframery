<script lang="ts">
  import { Minus, Plus, Trash2 } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Separator } from "$lib/components/keyframery/separator"
  import { type OrderLine, variantTitle } from "./data"
  import { money } from "./format"
  import { Choice, icon, LabelledField, PrintPhoto } from "./kit"
  import { useStore } from "./store.svelte"
  import { untrack } from "svelte"

  let { lines, setLines, wholesale, error }: { lines: OrderLine[]; setLines: (next: OrderLine[]) => void; wholesale: boolean; error?: string } = $props()
  const store = useStore()
  const snapshot = $derived(store.state)
  const active = $derived(snapshot.products.filter((p) => p.status === "active"))
  let productId = $state(untrack(() => active[0]?.id ?? ""))
  const product = $derived(active.find((p) => p.id === productId))
  let variantId = $state(untrack(() => product?.variants[0]?.id ?? ""))
  const variant = $derived(product?.variants.find((v) => v.id === variantId) ?? product?.variants[0])
  const priceOf = (cents: number) => (wholesale ? Math.round((cents * 0.6) / 100) * 100 : cents)
  const add = () => {
    if (!product || !variant) return
    const existing = lines.find((l) => l.variantId === variant.id)
    if (existing) return setLines(lines.map((l) => (l === existing ? { ...l, quantity: l.quantity + 1 } : l)))
    setLines([...lines, { productId: product.id, variantId: variant.id, name: product.name, variantTitle: variantTitle(variant), photo: product.photo, quantity: wholesale ? 2 : 1, price: priceOf(variant.price) }])
  }
  const change = (line: OrderLine, by: number) => setLines(lines.flatMap((l) => (l === line ? (l.quantity + by > 0 ? [{ ...l, quantity: l.quantity + by }] : []) : [l])))
</script>

<CardHeader>
  <CardTitle>Prints</CardTitle>
  <CardDescription>{wholesale ? "Trade price: 40% off, unframed sizes sell best." : "Retail prices, VAT included."}</CardDescription>
</CardHeader>
<CardContent class="flex flex-col gap-4">
  <div class="grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-end">
    <LabelledField label="Print">
      <Choice label="Print" value={productId} onChange={(id) => {
          productId = id
          variantId = active.find((p) => p.id === id)?.variants[0]?.id ?? ""
        }} options={active.map((p) => ({ value: p.id, label: p.name }))} />
    </LabelledField>
    <LabelledField label="Size and finish">
      <Choice label="Size and finish" value={variant?.id ?? null} onChange={(id) => { variantId = id }} options={(product?.variants ?? []).map((v) => ({ value: v.id, label: `${variantTitle(v)} · ${money(priceOf(v.price))}`, disabled: v.stock === 0 }))} />
    </LabelledField>
    <Button onclick={add} disabled={!variant || variant.stock === 0}>
      <Plus {...icon} />
      Add
    </Button>
  </div>
  {#if error}
    <p class="text-[12px] text-destructive">{error}</p>
  {/if}
  {#if lines.length}
    <ul class="flex flex-col" aria-label="Prints in this order">
      {#each lines as line, i (line.variantId)}
        <li>
          {#if i > 0}
            <Separator class="my-3" />
          {/if}
          <div class="flex items-center gap-3">
            <PrintPhoto src={line.photo} />
            <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-[13px]">
              <span class="truncate font-medium">{line.name}</span>
              <span class="truncate text-[12px] text-muted-foreground">
                {line.variantTitle} · {money(line.price)}
              </span>
            </div>
            <div class="flex items-center gap-1">
              <Button size="icon-sm" variant="ghost" aria-label={`One fewer ${line.name}`} onclick={() => change(line, -1)}>
                <Minus {...icon} />
              </Button>
              <span class="w-6 text-center text-[13px] tabular-nums" aria-label={`${line.quantity} of ${line.name}`}>
                {line.quantity}
              </span>
              <Button size="icon-sm" variant="ghost" aria-label={`One more ${line.name}`} onclick={() => change(line, 1)}>
                <Plus {...icon} />
              </Button>
            </div>
            <span class="w-20 text-end text-[13px] font-medium tabular-nums">{money(line.price * line.quantity)}</span>
            <Button size="icon-sm" variant="ghost" aria-label={`Remove ${line.name}`} onclick={() => setLines(lines.filter((l) => l !== line))}>
              <Trash2 {...icon} />
            </Button>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <Empty class="py-8">
      <EmptyHeader>
        <EmptyTitle>No prints yet</EmptyTitle>
        <EmptyDescription>Pick a print and a size above, then Add.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  {/if}
</CardContent>
