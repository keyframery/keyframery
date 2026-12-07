<script setup lang="ts">
import { UserRoundPlus } from "@lucide/vue"
import { computed, h, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem, MenuSeparator } from "@/components/keyframery/menu"

import { leadSources, leadStatuses, leadUrl, qualifiable, useQualify } from "../crm-lead"
import { counted } from "../crm-strings"
import { useTableQuery } from "../crm-table-query"
import type { Lead } from "../data"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore, type State } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import ConvertLeadDialog from "./ConvertLeadDialog.vue"
import CrmDeleteDialog from "./CrmDeleteDialog.vue"
import LeadSheet from "./LeadSheet.vue"
import LeadStatus from "./LeadStatus.vue"

type LeadRow = Lead & { owner?: State["team"][number] }
const readerLanguage = useLanguage()
const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const qualify = useQualify()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const canEdit = computed(() => can(state, "crm:write"))
const adding = ref(false)
const converting = ref<Lead | null>(null)
const convertOpen = ref(false)
const deleting = ref<Lead | null>(null)
const rows = computed(() => state.leads.map((lead): LeadRow => ({ ...lead, owner: state.team.find((person) => person.id === lead.ownerId) })))
const columns = computed<DataTableColumnDef<LeadRow>[]>(() => [
    {
      id: "name",
      header: t("Lead"),
      accessor: (row) => `${row.name} ${row.email} ${row.company}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        h("span", { "class": "flex min-w-0 items-center gap-2.5" }, [h(PersonAvatar, { "person": row, "size": "md" }), h("span", { "class": "flex min-w-0 flex-col items-start" }, [h(InlineLink, { "to": leadUrl(row.id), "class": "whitespace-normal text-start" }, { default: () => row.name }), h("span", { "class": "text-[12px] text-muted-foreground" }, row.company)])])
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: Object.entries(leadStatuses).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => h(LeadStatus, { "status": row.status }),
    },
    {
      id: "source",
      header: t("Source"),
      hideBelow: "md",
      filter: { options: Object.entries(leadSources).map(([value, label]) => ({ value, label: t(label) })) },
      cell: (row) => t(leadSources[row.source]),
    },
    {
      id: "owner", header: t("Owner"), hideBelow: "lg", accessor: (row) => row.owner?.name ?? "",
      cell: ({ owner }) => owner ? h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": owner }), owner.name]) : "—",
    },
    { id: "createdAt", header: t("Added"), hideBelow: "sm", cell: (row) => h("time", { "datetime": row.createdAt }, date(row.createdAt, readerLanguage.value)) },
  ])
const tableQuery = useTableQuery(columns, { filterKeys: ["status", "source"], defaultSort: { id: "createdAt", direction: "descending" } })

const remove = (lead: Lead) => {
    try {
      actions.deleteLead(lead.id)
    } catch (error) {
      toaster.error(error instanceof Error ? error.message : t("The lead could not be deleted."))
    }
  }
</script>

<template>
  <div :class="pageStack">
      <PageHeader :title='t("Leads")' :description='counted(t, rows.length, "{count} lead in your workspace", "{count} leads in your workspace")'><template #actions><template v-if="canEdit"><Button variant="primary" @click="() => adding = true"><UserRoundPlus v-bind="icon" />{{ t("Add lead") }}</Button></template></template></PageHeader>
      <DataTable :label="t('Leads')" :data="rows" :columns="columns" :selectable="false" v-bind="tableQuery.table"
        class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]">
        <DataTableToolbar :search-placeholder="t('Search leads')" />
        <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No leads found')" :empty-description="t('Try a different search or clear your filters.')">
          <template #row-actions="{ row }">
            <MenuItem value="open">
              <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, leadUrl(row.id)))"><component :is="children" /></a></template>
              {{ t("Open lead") }}
            </MenuItem>
            <template v-if="canEdit">
              <MenuItem v-if="qualifiable.has(row.status)" value="qualify" @click="qualify(row.id)">{{ t("Qualify") }}</MenuItem>
              <MenuItem v-if="row.status === 'qualified'" value="convert" @click="converting = row; convertOpen = true">{{ t("Convert") }}</MenuItem>
              <MenuSeparator />
              <MenuItem value="delete" destructive @click="deleting = row">{{ t("Delete") }}</MenuItem>
            </template>
          </template>
        </DataTableContent>
        <DataTableFooter />
      </DataTable>
      <template v-if="canEdit">
          <LeadSheet :open="adding" @close="() => adding = false" />
          <template v-if="converting"><ConvertLeadDialog :lead="converting" :open="convertOpen" @open-change="convertOpen = $event" /></template>
          <CrmDeleteDialog :name="deleting?.name ?? null" :description='deleting?.status === "converted"
              ? t("The contact and deal made from this lead stay in the CRM.")
              : t("The inquiry and its notes are removed from the leads list.")' @confirm="() => { if (deleting) remove(deleting) }" @close="() => deleting = null" />
        </template>
    </div>
</template>
