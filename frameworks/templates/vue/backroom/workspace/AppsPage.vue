<script setup lang="ts">
import { computed, ref } from "vue"
import { Search } from "@lucide/vue"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardFooter, CardTitle } from "@/components/keyframery/card"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/keyframery/empty"
import { Input } from "@/components/keyframery/input"
import type { App } from "../extras"
import { Choice, PageHeader, icon, pageStack } from "../kit"
import { useRouter } from "../router"
import { useStore } from "../store"
import ConnectDialog from "./ConnectDialog.vue"
import ManageDialog from "./ManageDialog.vue"

defineOptions({ inheritAttrs: false })
const SHOW = [
  { value: "all", label: "All apps" },
  { value: "connected", label: "Connected" },
  { value: "available", label: "Not connected" },
]
const SORT = [
  { value: "category", label: "By kind" },
  { value: "az", label: "A to Z" },
  { value: "za", label: "Z to A" },
]

const { state } = useStore()
const router = useRouter()
const search = computed(() => router.query.get("q") ?? "")
const show = computed(() => router.query.get("show") ?? "all")
const sort = computed(() => router.query.get("sort") ?? "category")
const connecting = ref<App | null>(null)
const managing = ref<App | null>(null)
const connected = computed(() => state.apps.filter((a) => a.connected).length)
const list = computed(() => {
  const query = search.value.trim().toLowerCase()
  return state.apps
    .filter((a) => show.value === "connected" ? a.connected : show.value === "available" ? !a.connected : true)
    .filter((a) => !query || `${a.name} ${a.category} ${a.description}`.toLowerCase().includes(query))
    .sort((a, b) => sort.value === "az" ? a.name.localeCompare(b.name) : sort.value === "za" ? b.name.localeCompare(a.name) : 0)
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader title="Apps" :description="`${connected} of ${state.apps.length} connected. Each one works with the orders, products and customers already here.`" />
    <div class="flex flex-wrap items-center gap-2">
      <div class="relative w-full sm:w-64">
        <Search v-bind="icon" class="pointer-events-none absolute start-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Search apps"
          placeholder="Search apps"
          :value="search"
          class="ps-8"
          @value-change="(value) => router.setQuery({ q: value || null }, { replace: true })"
        />
      </div>
      <Choice
        label="Show"
        :value="show"
        @change="(v) => router.setQuery({ show: v === 'all' ? null : v }, { replace: true })"
        :options="SHOW"
        class="w-40"
      />
      <Choice
        label="Sort"
        :value="sort"
        @change="(v) => router.setQuery({ sort: v === 'category' ? null : v }, { replace: true })"
        :options="SORT"
        class="w-36 sm:ms-auto"
      />
    </div>
    <template v-if="list.length">
      <ul class="grid gap-[var(--br-gap)] sm:grid-cols-2 xl:grid-cols-3" aria-label="Apps">
        <li v-for="a in list" :key="a.id">
          <Card class="h-full gap-4">
            <CardContent class="flex flex-1 flex-col gap-3">
              <div class="flex items-center gap-3">
                <span class="grid size-10 shrink-0 place-items-center rounded-[10px] bg-background shadow-[0_0_0_1px_var(--border)] dark:bg-white">
                  <img :src="a.logo" alt="" class="size-6 object-contain" />
                </span>
                <div class="flex min-w-0 flex-1 flex-col gap-0.5">
                  <CardTitle>{{ a.name }}</CardTitle>
                  <span class="text-[12px] text-muted-foreground">{{ a.category }}</span>
                </div>
                <template v-if="a.connected">
                  <Badge variant="success" class="shrink-0 self-start">Connected</Badge>
                </template>
              </div>
              <p class="line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">{{ a.connected && a.account ? a.account : a.description }}</p>
            </CardContent>
            <CardFooter>
              <template v-if="a.connected">
                <Button @click="managing = a">Manage</Button>
              </template>
              <template v-else>
                <Button variant="primary" @click="connecting = a">Connect</Button>
              </template>
            </CardFooter>
          </Card>
        </li>
      </ul>
    </template>
    <template v-else>
      <Empty class="py-16">
        <EmptyHeader>
          <EmptyTitle>No apps match</EmptyTitle>
          <EmptyDescription>Try another name, or show all apps.</EmptyDescription>
        </EmptyHeader>
        <Button @click="() => router.setQuery({ q: null, show: null }, { replace: true })">Clear the search</Button>
      </Empty>
    </template>
    <ConnectDialog :app="connecting" @close="connecting = null" />
    <ManageDialog :app="managing" @close="managing = null" />
  </div>
</template>
