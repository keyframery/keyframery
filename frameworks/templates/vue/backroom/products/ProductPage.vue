<script setup lang="ts">
import { computed, mergeProps, shallowRef } from "vue"
import { Archive, ArchiveRestore, ImageUp, Upload } from "@lucide/vue"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Checkbox, CheckboxGroup } from "@/components/keyframery/checkbox"
import { FileInput, FileInputDropzone, FileInputTrigger } from "@/components/keyframery/file-input"
import { Input } from "@/components/keyframery/input"
import { Meter, MeterIndicator, MeterTrack } from "@/components/keyframery/meter"
import { NumberInput, NumberInputControl, NumberInputGroup } from "@/components/keyframery/number-input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"
import { Textarea } from "@/components/keyframery/textarea"
import { type Collection, type Finish, iso, type Product, type ProductStatus, type Size, type Variant } from "../data"
import { ErrorPage } from "../errors"
import { count, moneyWhole, plural } from "../format"
import { Choice, icon, LabelledField, pageStack, PageHeader, PRODUCT_STATUS, stockOf } from "../kit"
import { linkProps, useRouter } from "../router"
import { lowStockAt, useStore } from "../store"

import { useUnitsSold } from "./units-sold"

defineOptions({ inheritAttrs: false })

const COLLECTIONS: Collection[] = ["Coast", "Walks", "Places", "Kitchen"]

const SIZES: Size[] = ["30×40", "50×70", "70×100"]

const FINISHES: Finish[] = ["Unframed", "Oak frame", "Black frame"]

const PRINT_PRICE: Record<Size, number> = { "30×40": 4500, "50×70": 8500, "70×100": 14500 }

const FRAME_PRICE: Record<Size, number> = { "30×40": 5500, "50×70": 8500, "70×100": 12500 }

/* ------------------------------------------------------------------ the editor */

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

const { id } = defineProps<{ id: string | null }>()
const { state, actions } = useStore()
const router = useRouter()
const sold = useUnitsSold()
const existing = computed(() => id ? state.products.find((p) => p.id === id) : undefined)
const draft = shallowRef<Product>(existing.value ?? blankProduct())
const sizes = shallowRef<Size[]>(["30×40", "50×70"])
const finishes = shallowRef<Finish[]>(["Unframed", "Oak frame"])
const errors = shallowRef<Record<string, string>>({})
const handleTouched = shallowRef(!!existing.value)

const isNew = computed(() => !existing.value)
const dirty = computed(() => isNew.value
  ? !!(draft.value.name || draft.value.description || draft.value.photo)
  : JSON.stringify(draft.value) !== JSON.stringify(existing.value))

function set(patch: Partial<Product>) {
  draft.value = { ...draft.value, ...patch }
}

function setVariant(variantId: string, patch: Partial<Variant>) {
  set({ variants: draft.value.variants.map((variant) => variant.id === variantId ? { ...variant, ...patch } : variant) })
}

function setName(name: string) {
  set({ name, ...(handleTouched.value ? {} : { handle: slugify(name) }) })
  errors.value = { ...errors.value, name: "" }
}

function setHandle(handle: string) {
  handleTouched.value = true
  set({ handle })
  errors.value = { ...errors.value, handle: "" }
}

function choosePhoto(files: File[]) {
  const [file] = files
  if (!file) return
  set({ photo: URL.createObjectURL(file) })
  errors.value = { ...errors.value, photo: "" }
}

function rejectPhoto() {
  errors.value = { ...errors.value, photo: "Use a JPEG, PNG or WebP under 20 MB." }
}

function toggleArchive() {
  const product = existing.value
  if (!product) return
  const status = product.status === "archived" ? "draft" : "archived"
  actions.updateProduct(product.id, { status }, status === "archived" ? "Product archived" : "Restored to drafts")
  set({ status })
}

function discard() {
  if (!existing.value) return
  draft.value = existing.value
  errors.value = {}
}

const save = () => {
  const next: Record<string, string> = {}
  if (!draft.value.name.trim()) next.name = "Give the print a name."
  const handle = slugify(draft.value.handle || draft.value.name)
  if (!handle) next.handle = "Use letters or numbers."
  else if (state.products.some((p) => p.handle === handle && p.id !== draft.value.id)) next.handle = `Another print already uses /${handle}.`
  if (!draft.value.photo) next.photo = "Add a photo of the print."
  if (isNew.value && (!sizes.value.length || !finishes.value.length)) next.variants = "Choose at least one size and one finish."
  if (!isNew.value && draft.value.variants.some((v) => v.price <= 0)) next.variants = "Every variant needs a price above €0."
  errors.value = next
  if (Object.keys(next).length) return
  if (isNew.value) {
    const newId = `p${Date.now().toString(36)}`
    const product: Product = { ...draft.value, id: newId, handle, name: draft.value.name.trim(), variants: variantsFor(newId, draft.value.name, sizes.value, finishes.value) }
    actions.createProduct(product)
    router.navigate(`/products/${newId}`, { replace: true })
  } else {
    actions.saveProduct({ ...draft.value, handle, name: draft.value.name.trim() })
  }
}
const units = computed(() => existing.value ? (sold.value.get(existing.value.id) ?? 0) : 0)
const lowAt = computed(() => state.settings.lowStockAt)
const stockInSize = (size: Size) => draft.value.variants.reduce((n, v) => n + (v.size === size ? v.stock : 0), 0)
</script>

<template>
  <ErrorPage v-if="id && !existing" code="404" />
  <div v-else :class="`${pageStack} pb-16`">
    <PageHeader
      :back='{ to: "/products", label: "Back to products" }'
      :title='existing?.name ?? "Add product"'
      :description='existing ? `${existing.collection} collection · ${plural(units, "unit")} sold in 30 days` : "A new print for the shop. It starts as a draft until you publish it."'
    >
      <template #badges v-if="existing">
        <Badge :variant="PRODUCT_STATUS[existing.status].variant">{{ PRODUCT_STATUS[existing.status].label }}</Badge>
      </template>
      <template #actions v-if="existing">
        <Button
          @click="toggleArchive"
        >
          <ArchiveRestore v-if='existing.status === "archived"' v-bind="icon" />
          <Archive v-else v-bind="icon" />
          {{ existing.status === "archived" ? "Restore" : "Archive" }}
        </Button>
      </template>
    </PageHeader>
    <div class="grid gap-[var(--br-gap)] lg:grid-cols-[minmax(0,1fr)_320px]">
      <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
        <Card>
          <CardHeader><CardTitle>Details</CardTitle></CardHeader>
          <CardContent class="flex flex-col gap-4">
            <LabelledField label="Name" :error="errors.name">
              <Input
                :value="draft.name"
                placeholder="Harbour at dawn"
                @value-change="setName"
              />
            </LabelledField>
            <LabelledField label="Description" hint="One or two sentences. It shows under the photo in the shop.">
              <Textarea :value="draft.description" :rows="3" @value-change="set({ description: $event })" />
            </LabelledField>
            <LabelledField label="Address in the shop" :error="errors.handle" :hint='`tidelineprints.com/prints/${slugify(draft.handle || draft.name) || "…"}`'>
              <Input
                :value="draft.handle"
                :spellcheck="false"
                @value-change="setHandle"
              />
            </LabelledField>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Photo</CardTitle>
            <CardDescription>A JPEG or PNG of the print itself, at least 2000 pixels on the long side.</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4 sm:flex-row sm:items-stretch">
            <img v-if="draft.photo" :src="draft.photo" :alt="draft.name" class="aspect-[4/5] w-full rounded-[12px] object-cover ring-1 ring-black/5 sm:w-44 dark:ring-white/10" />
            <FileInput
              accept="image/jpeg,image/png,image/webp"
              :max-size="20_000_000"
              :value="[]"
              @value-change="choosePhoto"
              @reject="rejectPhoto"
              class="flex-1"
            >
              <FileInputDropzone class="h-full min-h-40 justify-center">
                <ImageUp :size="22" :stroke-width="1.5" aria-hidden="true" class="mb-2 text-muted-foreground" />
                <p class="mb-3 text-[13px] text-muted-foreground">{{ draft.photo ? "Drop a new photo to replace it" : "Drop the photo here" }}</p>
                <FileInputTrigger>
                  <Upload v-bind="icon" />
                  Choose a photo
                </FileInputTrigger>
              </FileInputDropzone>
            </FileInput>
          </CardContent>
          <p v-if="errors.photo" class="px-[var(--card-padding,1.25rem)] text-[12px] text-destructive">{{ errors.photo }}</p>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{{ isNew ? "Sizes and finishes" : "Variants" }}</CardTitle>
            <CardDescription>{{ isNew ? "Every size you pick comes in every finish you pick, at the shop's usual prices. You can change prices after." : `Stock at or under a variant's low-stock level counts as running low: ${lowAt} unless Inventory sets its own.` }}</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col gap-4">
            <div v-if="isNew" class="grid gap-5 sm:grid-cols-2">
              <CheckboxGroup aria-label="Sizes" :value="sizes" @value-change="(v) => sizes = v as Size[]" class="flex flex-col gap-2.5">
                <span class="text-[13px] font-medium">Sizes</span>
                <label v-for="size in SIZES" :key="size" class="flex items-center gap-2.5 text-[13px]">
                  <Checkbox :value="size" />
                  {{ size }} cm <span class="text-muted-foreground">from {{ moneyWhole(PRINT_PRICE[size]) }}</span>
                </label>
              </CheckboxGroup>
              <CheckboxGroup aria-label="Finishes" :value="finishes" @value-change="(v) => finishes = v as Finish[]" class="flex flex-col gap-2.5">
                <span class="text-[13px] font-medium">Finishes</span>
                <label v-for="finish in FINISHES" :key="finish" class="flex items-center gap-2.5 text-[13px]">
                  <Checkbox :value="finish" />
                  {{ finish }}
                </label>
              </CheckboxGroup>
            </div>
            <div v-else class="-mx-[var(--card-padding,1.25rem)] overflow-x-auto px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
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
                  <TableRow v-for="v in draft.variants" :key="v.id">
                    <TableCell>
                      <span class="flex flex-col gap-0.5">
                        <span class="font-medium">{{ v.size }} cm · {{ v.finish }}</span>
                        <span v-if="v.stock <= lowStockAt(state, v)" class="text-[12px] text-[color:var(--chart-4)]">{{ v.stock === 0 ? "Out of stock" : "Running low" }}</span>
                      </span>
                    </TableCell>
                    <TableCell class="hidden font-mono text-[12px] text-muted-foreground md:table-cell">{{ v.sku }}</TableCell>
                    <TableCell>
                      <NumberInput
                        :value="v.price / 100"
                        :min="0"
                        :step="5"
                        :format='{ style: "currency", currency: "EUR", maximumFractionDigits: 0 }'
                        @value-change="(n: number | null) => setVariant(v.id, { price: Math.round((n ?? 0) * 100) })"
                      >
                        <NumberInputGroup><NumberInputControl :aria-label="`Price, ${v.size} ${v.finish}`" /></NumberInputGroup>
                      </NumberInput>
                    </TableCell>
                    <TableCell>
                      <NumberInput :value="v.stock" :min="0" :step="1" @value-change="(n: number | null) => setVariant(v.id, { stock: Math.max(0, Math.round(n ?? 0)) })">
                        <NumberInputGroup><NumberInputControl :aria-label="`Stock, ${v.size} ${v.finish}`" /></NumberInputGroup>
                      </NumberInput>
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            <p v-if="errors.variants" class="text-[12px] text-destructive">{{ errors.variants }}</p>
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
            <Choice
              label="Status"
              :value="draft.status"
              @change="(v) => set({ status: v as ProductStatus })"
              :options="Object.entries(PRODUCT_STATUS).map(([value, { label }]) => ({ value, label }))"
            />
            <LabelledField label="Collection">
              <Choice label="Collection" :value="draft.collection" @change="(v) => set({ collection: v as Collection })" :options="COLLECTIONS.map((c) => ({ value: c, label: c }))" />
            </LabelledField>
          </CardContent>
        </Card>
        <Card v-if="existing">
          <CardHeader>
            <CardTitle>Stock</CardTitle>
            <CardDescription>{{ plural(stockOf(draft), "print") }} across {{ plural(draft.variants.length, "variant") }}</CardDescription>
            <CardAction v-if='router.exists("/inventory")'>
              <Button size="sm">
                <template #render="{ props: partProps, children }">
                  <a v-bind="mergeProps(partProps, linkProps(router, `/inventory?product=${existing.id}`))"><component :is="children" /></a>
                </template>
                Adjust
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent class="flex flex-col gap-3">
            <Meter v-for="size in SIZES" :key="size" :value="Math.min(stockInSize(size), 60)" :max="60" :aria-label="`${size} cm in stock`" class="flex flex-col gap-1.5">
              <span class="flex w-full justify-between text-[12px]">
                <span>{{ size }} cm</span><span class="text-muted-foreground tabular-nums">{{ count(stockInSize(size)) }}</span>
              </span>
              <MeterTrack><MeterIndicator /></MeterTrack>
            </Meter>
          </CardContent>
        </Card>
      </div>
    </div>
    <!-- The save bar: it rises while there are changes to keep. -->
    <div
      :data-dirty='dirty || isNew ? "" : undefined'
      class="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex translate-y-6 justify-center px-4 opacity-0 transition-[translate,opacity] duration-[calc(320ms*var(--kf-speed,1))] ease-[var(--ease-spring)] data-dirty:pointer-events-auto data-dirty:translate-y-0 data-dirty:opacity-100 motion-reduce:transition-none"
    >
      <div
        class="flex items-center gap-3 rounded-[14px] bg-popover py-2 ps-4 pe-2 text-[13px] text-popover-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_32px_-8px_rgb(0_0_0/0.3)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1),0_12px_32px_-8px_rgb(0_0_0/0.8)]"
      >
        <span class="text-muted-foreground">{{ isNew ? "New print, not saved yet" : "Unsaved changes" }}</span>
        <Button v-if="!isNew" size="sm" variant="ghost" @click="discard" :disabled="!dirty">Discard</Button>
        <Button size="sm" variant="primary" @click="save" :disabled="!isNew && !dirty">{{ isNew ? "Save draft" : "Save" }}</Button>
      </div>
    </div>
  </div>
</template>
