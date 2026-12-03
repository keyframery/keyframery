<script lang="ts">
  import { Archive, ArchiveRestore, ImageUp, Upload } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Checkbox, CheckboxGroup } from "$lib/components/keyframery/checkbox"
  import { FileInput, FileInputDropzone, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { Input } from "$lib/components/keyframery/input"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"
  import { NumberInput, NumberInputControl, NumberInputGroup } from "$lib/components/keyframery/number-input"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { type Collection, type Finish, iso, type Product, type ProductStatus, type Size, type Variant } from "./data"
  import { ErrorPage } from "./errors"
  import { count, moneyWhole, plural } from "./format"
  import { Choice, icon, LabelledField, pageStack, PageHeader, PRODUCT_STATUS, stockOf } from "./kit"
  import { unitsSold } from "./products"
  import { linkProps, useRouter } from "./router.svelte"
  import { lowStockAt, useStore } from "./store.svelte"

  const COLLECTIONS: Collection[] = ["Coast", "Walks", "Places", "Kitchen"]
  const SIZES: Size[] = ["30×40", "50×70", "70×100"]
  const FINISHES: Finish[] = ["Unframed", "Oak frame", "Black frame"]
  const PRINT_PRICE: Record<Size, number> = { "30×40": 4500, "50×70": 8500, "70×100": 14500 }
  const FRAME_PRICE: Record<Size, number> = { "30×40": 5500, "50×70": 8500, "70×100": 12500 }
  const priceFormat = { style: "currency", currency: "EUR", maximumFractionDigits: 0 } as const
  const noFiles: File[] = []

  const blankProduct = (): Product => ({
    id: "",
    handle: "",
    name: "",
    collection: "Coast",
    photo: "",
    description: "",
    status: "draft",
    createdAt: iso(Date.now()),
    variants: [],
  })
  const slugify = (text: string) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
  const sizeCode = (size: Size) => size.replace("×", "x")
  const finishCode = (finish: Finish) => (finish === "Unframed" ? "u" : finish === "Oak frame" ? "o" : "b")

  /** Every chosen size in every chosen finish, at the shop's usual prices. */
  function variantsFor(id: string, name: string, sizes: Size[], finishes: Finish[]): Variant[] {
    const code = (slugify(name).replaceAll("-", "").slice(0, 6) || "NEW").toUpperCase()
    return SIZES.filter((s) => sizes.includes(s)).flatMap((size) =>
      FINISHES.filter((f) => finishes.includes(f)).map((finish) => ({
        id: `${id}-${sizeCode(size)}-${finishCode(finish)}`,
        productId: id,
        size,
        finish,
        sku: `TP-${code}-${size.replace("×", "")}-${finish === "Unframed" ? "U" : finish === "Oak frame" ? "OK" : "BK"}`,
        price: PRINT_PRICE[size] + (finish === "Unframed" ? 0 : FRAME_PRICE[size]),
        stock: finish === "Unframed" ? 20 : 4,
      })),
    )
  }

  let { id }: { id: string | null } = $props()
  const store = useStore()
  const { actions } = store
  const router = useRouter()
  const shop = $derived(store.state)
  const sold = $derived(unitsSold(shop.orders))
  const existing = $derived(id ? shop.products.find((p) => p.id === id) : undefined)
  let draft = $state.raw<Product>(untrack(() => existing ?? blankProduct()))
  let sizes = $state.raw<Size[]>(["30×40", "50×70"])
  let finishes = $state.raw<Finish[]>(["Unframed", "Oak frame"])
  let errors = $state<Record<string, string>>({})
  let handleTouched = $state(untrack(() => !!existing))
  const isNew = $derived(!existing)
  const dirty = $derived(isNew ? !!(draft.name || draft.description || draft.photo) : JSON.stringify(draft) !== JSON.stringify(existing))
  const units = $derived(existing ? (sold.get(existing.id) ?? 0) : 0)
  const lowAt = $derived(shop.settings.lowStockAt)

  function set(patch: Partial<Product>) {
    draft = { ...draft, ...patch }
  }

  function setVariant(variantId: string, patch: Partial<Variant>) {
    set({ variants: draft.variants.map((v) => (v.id === variantId ? { ...v, ...patch } : v)) })
  }

  function toggleStatus(product: Product) {
    const status: ProductStatus = product.status === "archived" ? "draft" : "archived"
    actions.updateProduct(product.id, { status }, status === "archived" ? "Product archived" : "Restored to drafts")
    set({ status })
  }

  function setName(name: string) {
    set({ name, ...(handleTouched ? null : { handle: slugify(name) }) })
    errors.name = ""
  }

  function setHandle(handle: string) {
    handleTouched = true
    set({ handle })
    errors.handle = ""
  }

  function setPhoto(files: File[]) {
    const file = files[0]
    if (!file) return
    set({ photo: URL.createObjectURL(file) })
    errors.photo = ""
  }

  function save() {
    const next: Record<string, string> = {}
    if (!draft.name.trim()) next.name = "Give the print a name."
    const handle = slugify(draft.handle || draft.name)
    if (!handle) next.handle = "Use letters or numbers."
    else if (shop.products.some((p) => p.handle === handle && p.id !== draft.id)) next.handle = `Another print already uses /${handle}.`
    if (!draft.photo) next.photo = "Add a photo of the print."
    if (isNew && (!sizes.length || !finishes.length)) next.variants = "Choose at least one size and one finish."
    if (!isNew && draft.variants.some((v) => v.price <= 0)) next.variants = "Every variant needs a price above €0."
    errors = next
    if (Object.keys(next).length) return
    if (isNew) {
      const newId = `p${Date.now().toString(36)}`
      const product: Product = { ...draft, id: newId, handle, name: draft.name.trim(), variants: variantsFor(newId, draft.name, sizes, finishes) }
      actions.createProduct(product)
      router.navigate(`/products/${newId}`, { replace: true })
    } else {
      actions.saveProduct({ ...draft, handle, name: draft.name.trim() })
    }
  }

  function discard() {
    if (existing) draft = existing
    errors = {}
  }
</script>

{#if id && !existing}
  <ErrorPage code="404" />
{:else}
  <div class={`${pageStack} pb-16`}>
    <PageHeader
      back={{ to: "/products", label: "Back to products" }}
      title={existing?.name ?? "Add product"}
      description={existing ? `${existing.collection} collection · ${plural(units, "unit")} sold in 30 days` : "A new print for the shop. It starts as a draft until you publish it."}
      badges={existing ? badges : undefined}
      actions={existing ? actionsSlot : undefined}
    />
    {#snippet badges()}
      {#if existing}
        <Badge variant={PRODUCT_STATUS[existing.status].variant}>{PRODUCT_STATUS[existing.status].label}</Badge>
      {/if}
    {/snippet}
    {#snippet actionsSlot()}
      {#if existing}
        {@const product = existing}
        <Button onclick={() => toggleStatus(product)}>
          {#if product.status === "archived"}<ArchiveRestore {...icon} />{:else}<Archive {...icon} />{/if}
          {product.status === "archived" ? "Restore" : "Archive"}
        </Button>
      {/if}
    {/snippet}

    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader><CardTitle>Details</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <LabelledField label="Name" error={errors.name}>
              <Input value={draft.name} placeholder="Harbour at dawn" onValueChange={setName} />
            </LabelledField>
            <LabelledField label="Description" hint="One or two sentences. It shows under the photo in the shop.">
              <Textarea value={draft.description} rows={3} onValueChange={(description) => set({ description })} />
            </LabelledField>
            <LabelledField label="Address in the shop" error={errors.handle} hint={`tidelineprints.com/prints/${slugify(draft.handle || draft.name) || "…"}`}>
              <Input value={draft.handle} spellcheck={false} onValueChange={setHandle} />
            </LabelledField>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Photo</CardTitle>
            <CardDescription>A JPEG or PNG of the print itself, at least 2000 pixels on the long side.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4 sm:flex-row sm:items-stretch">
            {#if draft.photo}
              <img src={draft.photo} alt={draft.name} class="aspect-[4/5] w-full rounded-[12px] object-cover ring-1 ring-black/5 sm:w-44 dark:ring-white/10" />
            {/if}
            <FileInput
              accept="image/jpeg,image/png,image/webp"
              maxSize={20_000_000}
              value={noFiles}
              onValueChange={setPhoto}
              onReject={() => { errors.photo = "Use a JPEG, PNG or WebP under 20 MB." }}
              class="flex-1"
            >
              <FileInputDropzone class="h-full min-h-40 justify-center">
                <ImageUp size={22} strokeWidth={1.5} aria-hidden="true" class="mb-2 text-muted-foreground" />
                <p class="mb-3 text-[13px] text-muted-foreground">{draft.photo ? "Drop a new photo to replace it" : "Drop the photo here"}</p>
                <FileInputTrigger><Upload {...icon} /> Choose a photo</FileInputTrigger>
              </FileInputDropzone>
            </FileInput>
          </CardContent>
          {#if errors.photo}<p class="px-[var(--card-padding,1.25rem)] text-[12px] text-destructive">{errors.photo}</p>{/if}
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{isNew ? "Sizes and finishes" : "Variants"}</CardTitle>
            <CardDescription>
              {isNew ? "Every size you pick comes in every finish you pick, at the shop's usual prices. You can change prices after." : `Stock at or under a variant's low-stock level counts as running low: ${lowAt} unless Inventory sets its own.`}
            </CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            {#if isNew}
              <div class="grid gap-5 sm:grid-cols-2">
                <CheckboxGroup aria-label="Sizes" value={sizes} onValueChange={(v) => { sizes = v as Size[] }} class="flex flex-col gap-2.5">
                  <span class="text-[13px] font-medium">Sizes</span>
                  {#each SIZES as size (size)}
                    <label class="flex items-center gap-2.5 text-[13px]">
                      <Checkbox value={size} />
                      {size} cm <span class="text-muted-foreground">from {moneyWhole(PRINT_PRICE[size])}</span>
                    </label>
                  {/each}
                </CheckboxGroup>
                <CheckboxGroup aria-label="Finishes" value={finishes} onValueChange={(v) => { finishes = v as Finish[] }} class="flex flex-col gap-2.5">
                  <span class="text-[13px] font-medium">Finishes</span>
                  {#each FINISHES as finish (finish)}
                    <label class="flex items-center gap-2.5 text-[13px]">
                      <Checkbox value={finish} /> {finish}
                    </label>
                  {/each}
                </CheckboxGroup>
              </div>
            {:else}
              <div class="-mx-[var(--card-padding,1.25rem)] overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
                <Table aria-label="Variants" class="w-full min-w-[560px]">
                  <TableHeader>
                    <TableRow>
                      <TableHead class="text-start">Size and finish</TableHead>
                      <TableHead class="hidden text-start md:table-cell">SKU</TableHead>
                      <TableHead class="w-32 text-start">Price</TableHead>
                      <TableHead class="w-28 text-start">Stock</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {#each draft.variants as v (v.id)}
                      <TableRow>
                        <TableCell>
                          <span class="flex flex-col gap-0.5">
                            <span class="font-medium">{v.size} cm · {v.finish}</span>
                            {#if v.stock <= lowStockAt(shop, v)}
                              <span class="text-[12px] text-[color:var(--chart-4)]">{v.stock === 0 ? "Out of stock" : "Running low"}</span>
                            {/if}
                          </span>
                        </TableCell>
                        <TableCell class="hidden font-mono text-[12px] text-muted-foreground md:table-cell">{v.sku}</TableCell>
                        <TableCell>
                          <NumberInput value={v.price / 100} min={0} step={5} format={priceFormat} onValueChange={(n) => setVariant(v.id, { price: Math.round((n ?? 0) * 100) })}>
                            <NumberInputGroup><NumberInputControl aria-label={`Price, ${v.size} ${v.finish}`} /></NumberInputGroup>
                          </NumberInput>
                        </TableCell>
                        <TableCell>
                          <NumberInput value={v.stock} min={0} step={1} onValueChange={(n) => setVariant(v.id, { stock: Math.max(0, Math.round(n ?? 0)) })}>
                            <NumberInputGroup><NumberInputControl aria-label={`Stock, ${v.size} ${v.finish}`} /></NumberInputGroup>
                          </NumberInput>
                        </TableCell>
                      </TableRow>
                    {/each}
                  </TableBody>
                </Table>
              </div>
            {/if}
            {#if errors.variants}<p class="text-[12px] text-destructive">{errors.variants}</p>{/if}
          </CardContent>
        </Card>
      </div>

      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader>
            <CardTitle>Status</CardTitle>
            <CardDescription>Only active prints show in the shop.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <Choice label="Status" value={draft.status} onChange={(v) => set({ status: v as ProductStatus })} options={Object.entries(PRODUCT_STATUS).map(([value, { label }]) => ({ value, label }))} />
            <LabelledField label="Collection">
              <Choice label="Collection" value={draft.collection} onChange={(v) => set({ collection: v as Collection })} options={COLLECTIONS.map((c) => ({ value: c, label: c }))} />
            </LabelledField>
          </CardContent>
        </Card>
        {#if existing}
          <Card>
            <CardHeader>
              <CardTitle>Stock</CardTitle>
              <CardDescription>{plural(stockOf(draft), "print")} across {plural(draft.variants.length, "variant")}</CardDescription>
              {#if router.exists("/inventory")}
                {@const link = linkProps(router, `/inventory?product=${existing.id}`)}
                <CardAction>
                  <Button size="sm" onclick={link.onclick}>
                    {#snippet render({ props, children, state })}
                      <a {...props} href={link.href}>{@render children?.(state)}</a>
                    {/snippet}
                    Adjust
                  </Button>
                </CardAction>
              {/if}
            </CardHeader>
            <CardContent class="flex flex-col gap-3">
              {#each SIZES as size (size)}
                {@const stock = draft.variants.filter((v) => v.size === size).reduce((n, v) => n + v.stock, 0)}
                <Meter value={Math.min(stock, 60)} max={60} aria-label={`${size} cm in stock`} class="flex flex-col gap-1.5">
                  <span class="flex w-full justify-between text-[12px]">
                    <span>{size} cm</span>
                    <span class="text-muted-foreground tabular-nums">{count(stock)}</span>
                  </span>
                  <MeterTrack><MeterIndicator /></MeterTrack>
                </Meter>
              {/each}
            </CardContent>
          </Card>
        {/if}
      </div>
    </div>

    <!-- The save bar rises while there are changes to keep. -->
    <div
      data-dirty={dirty || isNew ? "" : undefined}
      class="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex translate-y-6 justify-center px-4 opacity-0 transition-[translate,opacity] duration-[calc(320ms*var(--kf-speed,1))] ease-[var(--ease-spring)] data-dirty:pointer-events-auto data-dirty:translate-y-0 data-dirty:opacity-100 motion-reduce:transition-none"
    >
      <div class="flex items-center gap-3 rounded-[14px] bg-popover py-2 ps-4 pe-2 text-[13px] text-popover-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.3)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_12px_32px_-8px_rgb(0_0_0/0.8)]">
        <span class="text-muted-foreground">{isNew ? "New print, not saved yet" : "Unsaved changes"}</span>
        {#if !isNew}<Button size="sm" variant="ghost" onclick={discard} disabled={!dirty}>Discard</Button>{/if}
        <Button size="sm" variant="primary" onclick={save} disabled={!isNew && !dirty}>{isNew ? "Save draft" : "Save"}</Button>
      </div>
    </div>
  </div>
{/if}
