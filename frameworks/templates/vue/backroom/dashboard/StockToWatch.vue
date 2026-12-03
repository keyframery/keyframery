<script setup lang="ts">
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Item } from "@/components/keyframery/item"

import { plural } from "../format"
import { linkProps, useRouter } from "../router"
import { lowStock, useStore } from "../store"

defineOptions({ inheritAttrs: false })

const { state } = useStore()
const router = useRouter()
const rows = computed(() => lowStock(state))
const out = computed(() => rows.value.filter((r) => r.level === "out").length)
const target = computed(() => out.value && rows.value.length === out.value ? "/inventory?show=out" : "/inventory?show=low")
</script>

<template>
  <Card class="min-w-0 gap-3">
    <CardHeader>
      <CardTitle>Stock to watch</CardTitle>
      <CardDescription>{{ rows.length ? `${plural(out, 'variant')} out, ${rows.length - out} running low` : 'Every variant is above its low-stock level' }}</CardDescription>
      <CardAction v-if="router.exists('/inventory')">
        <Button size="sm">
          <template #render="{ props, children }">
            <a @click="linkProps(router, target).onClick($event)" v-bind="props" :href="router.href(target)"><component :is="children" /></a>
          </template>
          Inventory
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.5rem)]">
      <ul class="flex flex-col" aria-label="Stock to watch">
        <li v-for="{ product, variant, level } in rows.slice(0, 5)" :key="variant.id">
          <Item size="sm" class="gap-3 rounded-[10px] px-2 py-2">
            <template v-if="router.exists('/inventory')" #render="{ props, children }">
              <a @click="linkProps(router, `/inventory?product=${product.id}&show=${level}`).onClick($event)" v-bind="props" :href="router.href(`/inventory?product=${product.id}&show=${level}`)" :aria-label="`${product.name}, ${variant.size} cm ${variant.finish}, ${level === 'out' ? 'out of stock' : `${variant.stock} left`}`">
                <component :is="children" />
              </a>
            </template>
            <template #default>
              <img :src="product.photo" alt="" class="size-10 shrink-0 rounded-[9px] object-cover shadow-[inset_0_0_0_1px_rgb(0_0_0/0.06)]" />
              <span class="flex min-w-0 flex-1 flex-col gap-1">
                <span class="truncate text-[13px] leading-none font-medium">{{ product.name }}</span>
                <span class="truncate text-[12px] leading-none text-muted-foreground">{{ variant.size }} cm · {{ variant.finish }}</span>
              </span>
              <span class="shrink-0 text-[12px] tabular-nums" :class="level === 'out' ? 'text-destructive' : 'text-muted-foreground'">{{ level === 'out' ? 'Out of stock' : `${variant.stock} left` }}</span>
            </template>
          </Item>
        </li>
      </ul>
    </CardContent>
  </Card>
</template>
