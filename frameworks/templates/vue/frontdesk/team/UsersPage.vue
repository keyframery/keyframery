<script setup lang="ts">
import { LayoutGrid, List, UserPlus } from "@lucide/vue"
import { computed, h, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/keyframery/card"
import { DataTable, DataTableContent, DataTableEmpty, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { parts } from "@/components/keyframery/data-table/parts"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import type { Member } from "../data"
import { ago, count } from "../format"
import { translate, useLanguage } from "../i18n"
import { memberTitle } from "../team-kit"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { countKey, usePeopleT } from "../people-strings"
import { linkProps, useRouter } from "../router"
import { useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import MemberStatus from "./MemberStatus.vue"

const { state } = useStore()
const router = useRouter()
const t = usePeopleT()
const language = useLanguage()
const labels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const statuses = { active: "Active", invited: "Invited", unverified: "Unverified" } as const
const cards = computed(() => router.query.get("view") === "cards")
type UserRow = Member & { roleName: string }
const rows = computed(() => state.team.map((member): UserRow => ({
  ...member,
  roleName: translate(language.value, state.roles.find((role) => role.id === member.role)?.name ?? "Role"),
})))
const userPath = (id: string) => `/team/users/${encodeURIComponent(id)}`
const columns = computed<DataTableColumnDef<UserRow>[]>(() => [
  {
    id: "name", header: t("User"), searchable: true, hideable: false,
    accessor: (row) => `${row.name} ${row.email}`, sortValue: (row) => row.name,
    cell: (row) => h("div", { class: "flex min-w-0 items-center gap-2.5" }, [
      h(PersonAvatar, { person: row, size: "md" }),
      h("div", { class: "flex min-w-0 flex-col items-start" }, [
        h(InlineLink, { to: userPath(row.id), class: "max-w-full [&>span]:truncate" }, () => row.name),
        h("span", { class: "max-w-full truncate text-xs text-muted-foreground", dir: "ltr" }, row.email),
      ]),
    ]),
  },
  {
    id: "role", header: t("Role"), hideBelow: "sm",
    sortValue: (row) => row.roleName,
    filter: { title: t("Role"), options: state.roles.map((role) => ({ value: role.id, label: translate(language.value, role.name) })) },
    cell: (row) => h(Badge, { variant: "outline" }, () => row.roleName),
  },
  {
    id: "department", header: t("Department"), searchable: true, hideBelow: "md",
    cell: (row) => h("span", { class: "text-muted-foreground" }, row.department ? translate(language.value, row.department) : "—"),
  },
  {
    id: "status", header: t("Status"),
    filter: { title: t("Status"), options: Object.entries(statuses).map(([value, label]) => ({ value, label: t(label) })) },
    cell: (row) => h(MemberStatus, { status: row.status }),
  },
  {
    id: "lastActive", header: t("Last active"), align: "end", hideBelow: "lg",
    cell: (row) => h("span", { class: "text-muted-foreground" }, row.status === "invited" ? "—" : ago(row.lastActive, language.value)),
  },
])
const description = computed(() => {
  const length = rows.value.length
  const members = t(countKey(length, "1 member", "{count} members"), { count: count(length, language.value) })
  const active = t("{count} active in {workspace}", { count: count(rows.value.filter((row) => row.status === "active").length, language.value), workspace: state.settings.name })
  return `${members} · ${active}`
})
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Users')">
      <template #description><bdi>{{ description }}</bdi></template>
      <template v-if="router.canOpen('/team/users/new')" #actions>
        <Button variant="primary">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, '/team/users/new'))"><component :is="children" /></a></template>
          <UserPlus v-bind="icon" />{{ t("Create user") }}
        </Button>
      </template>
    </PageHeader>
    <DataTable :label="t('Users')" :data="rows" :columns="columns" :selectable="false"
      :default-page-size="12" :page-sizes="[12, 24, 48]" class="[--data-table-row-height:var(--fd-row-tall)]">
      <DataTableToolbar :search-placeholder="t('Search people…')" :show-view="!cards">
        <SegmentedControl :aria-label="t('User view')" :value="cards ? 'cards' : 'table'"
          class="[--segmented-control-height:1.5rem]" @value-change="(value) => router.setQuery({ view: value === 'cards' ? 'cards' : null })">
          <SegmentedControlItem value="table" :aria-label="t('Table view')"><List v-bind="icon" /></SegmentedControlItem>
          <SegmentedControlItem value="cards" :aria-label="t('Cards view')"><LayoutGrid v-bind="icon" /></SegmentedControlItem>
        </SegmentedControl>
      </DataTableToolbar>
      <parts.Content v-if="cards" v-slot="{ state: { entries } }">
        <div v-if="entries.length" class="grid gap-[var(--fd-gap)] @min-[33rem]/data-table:grid-cols-2 @min-[52rem]/data-table:grid-cols-3">
          <Card v-for="{ id, row } in entries as { id: string; row: UserRow }[]" :key="id" class="gap-3">
            <CardHeader class="flex min-w-0 items-center gap-3">
              <PersonAvatar :person="row" size="lg" />
              <div class="min-w-0">
                <CardTitle>
                  <template #render="{ props, children }"><h2 v-bind="props"><component :is="children" /></h2></template>
                  <InlineLink :to="userPath(row.id)" class="text-[15px]">{{ row.name }}</InlineLink>
                </CardTitle>
                <CardDescription class="truncate">{{ row.title ? memberTitle(row, language) : row.roleName }}</CardDescription>
              </div>
            </CardHeader>
            <CardContent><p dir="ltr" class="truncate text-start text-[13px] text-muted-foreground">{{ row.email }}</p></CardContent>
            <CardFooter class="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
              <Badge variant="outline">{{ row.roleName }}</Badge><MemberStatus :status="row.status" />
            </CardFooter>
          </Card>
        </div>
        <div v-else class="rounded-[14px] border border-border"><DataTableEmpty :title="t('No users match')" :labels="rowLabels" /></div>
      </parts.Content>
      <DataTableContent :row-labels="rowLabels" v-else :empty-title="t('No users match')" :empty-description="t('Try another name or clear the filters.')" :column-labels="labels" />
      <DataTableFooter :label="t('users')" />
    </DataTable>
  </div>
</template>
