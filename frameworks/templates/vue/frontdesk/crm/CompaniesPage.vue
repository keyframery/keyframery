<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, h, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"

import { companyStatuses, companyUrl } from "../crm-company"
import { counted } from "../crm-strings"
import { useTableQuery } from "../crm-table-query"
import type { Company } from "../data"
import { count } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore, type State } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import CompanyIcon from "./CompanyIcon.vue"
import CompanySheet from "./CompanySheet.vue"
import CompanyStatus from "./CompanyStatus.vue"
import CrmDeleteDialog from "./CrmDeleteDialog.vue"

type CompanyRow = Company & { owner?: State["team"][number]; openDeals: number }
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const canEdit = computed(() => can(state, "crm:write"))
const sheetOpen = ref(false)
const editing = ref<Company>()
const deleting = ref<Company | null>(null)
const filterKeys = ["status", "industry"] as const
const rows = computed(() => {
    const openStages = new Set(state.dealStages.filter((stage) => stage.kind === "open").map((stage) => stage.id))
    const dealsByCompany = new Map<string, number>()
    for (const deal of state.deals) {
      if (openStages.has(deal.stageId)) dealsByCompany.set(deal.companyId, (dealsByCompany.get(deal.companyId) ?? 0) + 1)
    }
    return state.companies.map((company): CompanyRow => ({
      ...company,
      owner: state.team.find((person) => person.id === company.ownerId),
      openDeals: dealsByCompany.get(company.id) ?? 0,
    }))
  })
const columns = computed<DataTableColumnDef<CompanyRow>[]>(() => [
    {
      id: "name",
      header: t("Company"),
      accessor: (row) => `${row.name} ${row.domain}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        h("span", { "class": "flex min-w-0 items-center gap-2.5" }, [h(CompanyIcon, {}), h("span", { "class": "flex min-w-0 flex-col items-start" }, [h(InlineLink, { "to": companyUrl(row.id), "class": "whitespace-normal text-start" }, { default: () => row.name }), h("span", { "class": "text-[12px] text-muted-foreground", "dir": "ltr" }, row.domain)])])
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: Object.entries(companyStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => h(CompanyStatus, { "status": row.status }),
    },
    {
      id: "industry", header: t("Specialty"), searchable: true, hideBelow: "md",
      filter: { options: [...new Set(rows.value.map((row) => row.industry))].sort().map((value) => ({ value, label: translate(language.value, value) })) },
      /* The stored specialty filters; search also matches the name the reader sees. */
      accessor: (row) => [row.industry, translate(language.value, row.industry)],
      sortValue: (row) => translate(language.value, row.industry),
      cell: (row) => translate(language.value, row.industry),
    },
    {
      id: "location", header: t("Location"), hideBelow: "lg", searchable: true,
      accessor: ({ address }) => [address.city, address.region].filter(Boolean).join(", "),
    },
    {
      id: "owner", header: t("Owner"), hideBelow: "md", accessor: (row) => row.owner?.name ?? "",
      cell: ({ owner }) => owner ? h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": owner }), owner.name]) : "—",
    },
    { id: "openDeals", header: t("Open deals"), align: "end", hideBelow: "sm", className: "tabular-nums", cell: (row) => h("bdi", {}, count(row.openDeals, language.value)) },
  ])
const tableQuery = useTableQuery(columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })
const openSheet = (company?: Company) => {
    editing.value = company
    sheetOpen.value = true
  }
const remove = (company: Company) => {
    try {
      actions.deleteCompany(company.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The company could not be deleted."))
    }
  }
</script>

<template>
  <div :class="pageStack">
      <PageHeader :title='t("Companies")' :description='counted(t, rows.length, "{count} company in your workspace", "{count} companies in your workspace")'><template #actions><template v-if="canEdit"><Button variant="primary" @click="() => openSheet()"><Plus v-bind="icon" />{{ t("Add company") }}</Button></template></template></PageHeader>
      <DataTable :label="t('Companies')" class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]"
        :data="rows" :columns="columns" :selectable="false" v-bind="tableQuery.table">
        <DataTableToolbar :search-placeholder="t('Search companies')" />
        <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No companies found')" :empty-description="t('Try a different name or clear your filters.')">
          <template #row-actions="{ row }">
            <MenuItem value="open">
              <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, companyUrl(row.id)))"><component :is="children" /></a></template>
              {{ t("Open company") }}
            </MenuItem>
            <template v-if="canEdit">
              <MenuItem value="edit" @click="openSheet(row)">{{ t("Edit company") }}</MenuItem>
              <MenuSeparator />
              <MenuItem value="delete" destructive @click="deleting = row">{{ t("Delete") }}</MenuItem>
            </template>
          </template>
        </DataTableContent>
        <DataTableFooter />
      </DataTable>
            <template v-if="canEdit">
          <CompanySheet :company="editing" :open="sheetOpen" @close="() => sheetOpen = false" @create="(company) => router.navigate(companyUrl(company.id))" />
          <CrmDeleteDialog :name="deleting?.name ?? null" :description="t('Its contacts and leads stay in the CRM without a company. A company with deals, invoices, subscriptions or tickets can\'t be deleted.')" @confirm="() => { if (deleting) remove(deleting) }" @close="() => deleting = null" />
        </template>
    </div>
</template>
