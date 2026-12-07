<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, h } from "vue"

import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"

import { activityTypes, contextFor, kindsIn, recordUrl, urlFor } from "../crm-activity"
import { counted, fill } from "../crm-strings"
import type { Activity } from "../data"
import { date } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { useRouter } from "../router"
import { can, useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import ActivityDialog from "./ActivityDialog.vue"
import ActivityType from "./ActivityType.vue"

const readerLanguage = useLanguage()
const { state } = useStore()
const router = useRouter()
const t = useT()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const write = computed(() => can(state, "crm:write"))
const log = computed(() => write.value && router.query.get("log") === "1")
type ActivityRow = Activity & ReturnType<typeof contextFor>
const rows = computed<ActivityRow[]>(() => state.activities.map((activity) => ({ ...activity, ...contextFor(state, activity) })))
const columns = computed<DataTableColumnDef<ActivityRow>[]>( () => [
    {
      id: "activity", header: t("Activity"), accessor: (row) => `${row.title} ${row.body} ${t(activityTypes[row.type].label)}`,
      sortValue: (row) => row.title, searchable: true, hideable: false,
      cell: (row) => (
        h("div", { "class": "flex min-w-0 items-center gap-2.5" }, [h("span", { "class": "grid size-8 shrink-0 place-items-center rounded-lg bg-muted/70 text-muted-foreground" }, h(activityTypes[row.type].icon, icon)), h("span", { "class": "flex min-w-0 flex-col" }, [h(InlineLink, { "to": urlFor(row.id), "class": "max-w-full justify-start truncate text-start" }, { default: () => row.title }), h("span", { "class": "truncate text-[12px] text-muted-foreground" }, row.company?.name ?? t(activityTypes[row.type].label))])])
      ),
    },
    { id: "type", header: t("Type"), accessor: (row) => row.type, filter: { options: kindsIn(t) }, hideBelow: "md", cell: (row) => h(ActivityType, { "type": row.type }) },
    {
      id: "related", header: t("Related to"), accessor: (row) => [row.deal?.name, row.contact?.name, row.company?.name].filter(Boolean).join(" "),
      searchable: true, hideBelow: "lg",
      cell: (row) => row.deal ? h(InlineLink, { "to": recordUrl("deals", row.deal.id) }, { default: () => row.deal?.name })
        : row.contact ? h(InlineLink, { "to": recordUrl("contacts", row.contact.id) }, { default: () => row.contact?.name })
          : row.company ? h(InlineLink, { "to": recordUrl("companies", row.company.id) }, { default: () => row.company?.name })
            : h("span", { "class": "text-muted-foreground" }, "—"),
    },
    {
      id: "owner", header: t("Logged by"), accessor: (row) => row.owner?.name ?? "", searchable: true, hideBelow: "md",
      cell: (row) => row.owner ? h("span", { "class": "flex items-center gap-2" }, [h(PersonAvatar, { "person": row.owner }), row.owner.name]) : "—",
    },
    { id: "date", header: t("Logged"), accessor: (row) => row.createdAt, align: "end", cell: (row) => h("time", { "datetime": row.createdAt, "class": "whitespace-nowrap tabular-nums" }, date(row.createdAt, readerLanguage.value)) },
  ])
</script>

<template>
  <div :class="pageStack">
      <PageHeader :title='t("Activities")'><template #description><bdi>{{ fill(t("{activities} · Calls, meetings and notes"), { activities: counted(t, rows.length, "{count} activity", "{count} activities") }) }}</bdi></template><template #actions><template v-if="write"><Button variant="primary" @click='() => router.setQuery({ log: "1" })'><Plus v-bind="icon" />{{ t("Log activity") }}</Button></template></template></PageHeader>
      <DataTable :label="t('Activities')" :data="rows" :columns="columns" :selectable="false"
        :default-sort="{ id: 'date', direction: 'descending' }" :default-page-size="10" :page-sizes="[10, 20, 50]"
        class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]">
        <DataTableToolbar :search-placeholder="t('Search activities…')" />
        <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No activities found')" :empty-description="t('Try another search or clear the filters.')" />
        <DataTableFooter />
      </DataTable>
      <template v-if="log"><ActivityDialog @close="() => router.setQuery({ log: null, company: null, contact: null, deal: null })" /></template>
    </div>
</template>
