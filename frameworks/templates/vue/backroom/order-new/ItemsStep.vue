<script setup lang="ts">
import { computed, shallowRef } from "vue"
import { Minus, Plus, Trash2 } from "@lucide/vue"
import { Button } from "@/components/keyframery/button"
import { CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Separator } from "@/components/keyframery/separator"
import { type OrderLine, variantTitle } from "../data"
import { money } from "../format"
import { Choice, icon, LabelledField, PrintPhoto } from "../kit"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })

const { lines, setLines, wholesale, error } = defineProps<{ lines: OrderLine[]; setLines: (next: OrderLine[]) => void; wholesale: boolean; error?: string }>()
const { state } = useStore()
const active = computed(() => state.products.filter((p) => p.status === "active"))
const productId = shallowRef(active.value[0]?.id ?? "")
const product = computed(() => active.value.find((p) => p.id === productId.value))
const variantId = shallowRef(product.value?.variants[0]?.id ?? "")
const variant = computed(() => product.value?.variants.find((v) => v.id === variantId.value) ?? product.value?.variants[0])
const priceOf = (cents: number) => (wholesale ? Math.round((cents * 0.6) / 100) * 100 : cents)

function add() {
  const print = product.value
  const option = variant.value
  if (!print || !option) return
  const existing = lines.find((l) => l.variantId === option.id)
  if (existing) return setLines(lines.map((l) => (l === existing ? { ...l, quantity: l.quantity + 1 } : l)))
  setLines([...lines, { productId: print.id, variantId: option.id, name: print.name, variantTitle: variantTitle(option), photo: print.photo, quantity: wholesale ? 2 : 1, price: priceOf(option.price) }])
}
function change(line: OrderLine, by: number) {
  const quantity = line.quantity + by
  const otherLines = lines.filter((item) => item !== line)
  setLines(quantity > 0 ? lines.map((item) => item === line ? { ...item, quantity } : item) : otherLines)
}

function chooseProduct(id: string) {
  productId.value = id
  variantId.value = active.value.find((p) => p.id === id)?.variants[0]?.id ?? ""
}
</script>

<template>
  <CardHeader>
    <CardTitle>Prints</CardTitle>
    <CardDescription>{{ wholesale ? "Trade price: 40% off, unframed sizes sell best." : "Retail prices, VAT included." }}</CardDescription>
  </CardHeader>
  <CardContent class="flex flex-col gap-4">
    <div class="grid gap-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-end">
      <LabelledField label="Print">
        <Choice
          label="Print"
          :value="productId"
          @change="chooseProduct"
          :options="active.map((p) => ({ value: p.id, label: p.name }))"
        />
      </LabelledField>
      <LabelledField label="Size and finish">
        <Choice
          label="Size and finish"
          :value="variant?.id ?? null"
          @change="variantId = $event"
          :options="(product?.variants ?? []).map((v) => ({ value: v.id, label: `${variantTitle(v)} · ${money(priceOf(v.price))}`, disabled: v.stock === 0 }))"
        />
      </LabelledField>
      <Button @click="add" :disabled="!variant || variant.stock === 0">
        <Plus v-bind="icon" />
        Add
      </Button>
    </div>
    <p v-if="error" class="text-[12px] text-destructive">{{ error }}</p>
    <ul v-if="lines.length" class="flex flex-col" aria-label="Prints in this order">
      <li v-for="(line, i) in lines" :key="line.variantId">
        <Separator v-if="i > 0" class="my-3" />
        <div class="flex items-center gap-3">
          <PrintPhoto :src="line.photo" />
          <div class="flex min-w-0 flex-1 flex-col gap-0.5 text-[13px]">
            <span class="truncate font-medium">{{ line.name }}</span><span class="truncate text-[12px] text-muted-foreground">{{ line.variantTitle }} · {{ money(line.price) }}</span>
          </div>
          <div class="flex items-center gap-1">
            <Button size="icon-sm" variant="ghost" :aria-label="`One fewer ${line.name}`" @click="() => change(line, -1)"><Minus v-bind="icon" /></Button>
            <span class="w-6 text-center text-[13px] tabular-nums" :aria-label="`${line.quantity} of ${line.name}`">{{ line.quantity }}</span>
            <Button size="icon-sm" variant="ghost" :aria-label="`One more ${line.name}`" @click="() => change(line, 1)"><Plus v-bind="icon" /></Button>
          </div>
          <span class="w-20 text-end text-[13px] font-medium tabular-nums">{{ money(line.price * line.quantity) }}</span>
          <Button size="icon-sm" variant="ghost" :aria-label="`Remove ${line.name}`" @click="() => setLines(lines.filter((l) => l !== line))">
            <Trash2 v-bind="icon" />
          </Button>
        </div>
      </li>
    </ul>
    <Empty v-else class="py-8">
      <EmptyHeader>
        <EmptyTitle>No prints yet</EmptyTitle>
        <EmptyDescription>Pick a print and a size above, then Add.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  </CardContent>
</template>
