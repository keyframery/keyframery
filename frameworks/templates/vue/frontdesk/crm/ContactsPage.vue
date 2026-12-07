<script setup lang="ts">
import { Download, UserRoundCheck, UserRoundMinus, UserRoundPlus } from "@lucide/vue"
import { computed, h, mergeProps, ref } from "vue"

import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/keyframery/alert-dialog"
import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableBulkAction, DataTableBulkBar, DataTableContent, filterRows, searchRows, sortRows, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem } from "@/components/keyframery/menu"

import { counted, fill, type Translate } from "../crm-strings"
import { useTableQuery } from "../crm-table-query"
import type { Contact, Member } from "../data"
import { count, date } from "../format"
import { translate, useLanguage, useT } from "../i18n"
import { csvCell, downloadText, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, toaster, useStore } from "../store"
import { DataTableFooter, DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import ContactBadge from "./ContactBadge.vue"
import ContactSheet from "./ContactSheet.vue"

const path = "/crm/contacts"
const contactPath = (id: string) => `${path}/${encodeURIComponent(id)}`
const filterKeys = ["status", "company", "tags"] as const

type Row = Contact & { companyName: string; owner?: Member }

/** A phone number stays as typed: the formula guard below would otherwise prefix "+1 …" with an apostrophe. */
const phoneLike = /^\+?[\d\s().-]+$/
const PHONE_COLUMN = 2

function exportContacts(rows: Row[], t: Translate) {
  if (!rows.length) {
    toaster.info(t("No contacts match these filters"))
    return
  }
  const header = ["Name", "Email", "Phone", "Job title", "Company", "Owner", "Status", "Tags", "Added (UTC)"]
  const values = rows.map((row) => [
    row.name, row.email, row.phone ?? "", row.title, row.companyName, row.owner?.name ?? "",
    row.status, row.tags.join("; "), row.createdAt.slice(0, 10),
  ])
  const cell = (value: string, column: number) => {
    // Keep user-entered values as text in spreadsheet apps; only the Phone column may start with "+".
    const text = value.replace(/\r\n?/g, "\n")
    const phone = column === PHONE_COLUMN && phoneLike.test(text)
    return csvCell(/^\s*[=+@-]/.test(text) && !phone ? `'${text}` : text)
  }
  const file = `larkspur-contacts-${rows.length}.csv`
  downloadText(file, [header, ...values].map((row) => row.map((value, column) => cell(value, column)).join(",")).join("\r\n") + "\r\n")
  toaster.success(counted(t, rows.length, "Exported {count} contact", "Exported {count} contacts"), { description: file })
}

const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const language = useLanguage()
const columnLabels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const bulkLabels = computed(() => language.value === "en" ? undefined : {
  toolbar: t("Selected rows"),
  clear: t("Clear selection (Escape)"),
  selected: (total: number) => fill(t(total === 1 ? "{count} row selected" : "{count} rows selected"), { count: count(total, language.value) }),
})
const canEdit = computed(() => can(state, "crm:write"))
const canExport = computed(() => can(state, "export:read"))
const sheetOpen = ref(false)
const editing = ref<Contact>()
const deactivating = ref<Row[] | null>(null)

const rows = computed<Row[]>(() => {
  const companies = new Map(state.companies.map((company) => [company.id, company.name]))
  const owners = new Map(state.team.map((member) => [member.id, member]))
  return state.contacts.map((contact) => ({
    ...contact, companyName: companies.get(contact.companyId ?? "") ?? "", owner: owners.get(contact.ownerId),
  }))
})
const columns = computed<DataTableColumnDef<Row>[]>(() => [
    {
      id: "name",
      header: t("Contact"),
      accessor: (row) => `${row.name} ${row.email} ${row.phone ?? ""} ${row.title} ${row.companyName}`,
      sortValue: (row) => row.name,
      searchable: true,
      hideable: false,
      cell: (row) => (
        h("span", { "class": "flex min-w-0 items-center gap-2.5" }, [h(PersonAvatar, { "person": row, "size": "md" }), h("span", { "class": "flex min-w-0 max-w-56 flex-col gap-0.5 @max-[30rem]/data-table:max-w-32" }, [h(InlineLink, { "to": contactPath(row.id), "class": "min-w-0 max-w-full self-start" }, { default: () => h("span", { "class": "truncate" }, row.name) }), h("bdi", { "class": "block truncate text-[12px] text-muted-foreground" }, row.email)])])
      ),
    },
    {
      id: "company",
      header: t("Company"),
      accessor: (row) => row.companyId ?? "none",
      sortValue: (row) => row.companyName,
      hideBelow: "sm",
      filter: { options: [
        ...[...state.companies].sort((a, b) => a.name.localeCompare(b.name)).map((row) => ({ value: row.id, label: row.name })),
        { value: "none", label: t("No company") },
      ] },
      cell: (row) => row.companyId && row.companyName
        ? h(InlineLink, { "to": `/crm/companies/${encodeURIComponent(row.companyId)}`, "class": "font-medium" }, { default: () => row.companyName })
        : h("span", { "class": "text-muted-foreground" }, t("Unlinked")),
    },
    {
      id: "title",
      header: t("Job title"),
      hideBelow: "lg",
      cell: (row) => h("span", { "class": "text-muted-foreground" }, row.title ? translate(language.value, row.title) : "—"),
    },
    {
      id: "owner",
      header: t("Owner"),
      accessor: (row) => row.owner?.name ?? "",
      hideBelow: "md",
      cell: (row) => (
        h("span", { "class": "flex items-center gap-2" }, [row.owner && h(PersonAvatar, { "person": row.owner }), h("span", {}, row.owner?.name ?? t("Unassigned"))])
      ),
    },
    {
      id: "status",
      header: t("Status"),
      filter: { options: [{ value: "active", label: t("Active") }, { value: "inactive", label: t("Inactive") }] },
      cell: (row) => h(ContactBadge, { "status": row.status }),
    },
    {
      id: "tags",
      header: t("Tags"),
      hideBelow: "lg",
      filter: { options: [...new Set(rows.value.flatMap((row) => row.tags))].sort().map((value) => ({ value, label: translate(language.value, value) })) },
      cell: (row) => (
        h("span", { "class": "flex max-w-48 flex-wrap gap-1 break-words whitespace-normal" }, row.tags.map((tag) => h(Badge, { "key": tag, "variant": "outline", "class": "max-w-full" }, { default: () => h("span", { "class": "truncate" }, translate(language.value, tag)) })))
      ),
    },
    {
      id: "added",
      header: t("Added"),
      accessor: (row) => row.createdAt,
      hideBelow: "lg",
      cell: (row) => h("time", { "datetime": row.createdAt, "class": "text-muted-foreground" }, h("bdi", {}, date(row.createdAt, language.value))),
    },
  ])
const tableQuery = useTableQuery(columns, { filterKeys, defaultSort: { id: "name", direction: "ascending" } })
const visible = computed(() => {
  const query = tableQuery.value
  return sortRows(filterRows(searchRows(rows.value, columns.value, query.search), columns.value, query.filters), columns.value, query.sort)
})
const visibleIds = computed(() => new Set(visible.value.map((row) => row.id)))
const selected = computed(() => tableQuery.value.selected.filter((id) => visibleIds.value.has(id)))
const chosen = (ids: string[], status?: Contact["status"]) => visible.value.filter((row) => ids.includes(row.id) && (!status || row.status === status))

function statusChange(ids: string[], status: Contact["status"]) {
  try {
    actions.setContactsStatus(ids, status)
    deactivating.value = null
    tableQuery.value.setSelected([])
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("The contacts could not be updated."))
  }
}
function openSheet(contact?: Contact) {
  editing.value = contact
  sheetOpen.value = true
}
const description = computed(() => {
  const companyCount = new Set(rows.value.map((row) => row.companyId).filter(Boolean)).size
  const contacts = counted(t, rows.value.length, "{count} contact", "{count} contacts")
  return companyCount
    ? fill(t("{contacts} across {companies}"), { contacts, companies: counted(t, companyCount, "{count} company", "{count} companies") })
    : contacts
})
</script>

<template>
  <div :class="pageStack">
      <PageHeader :title='t("Contacts")'><template #description><bdi>{{ description }}</bdi></template><template #actions>
            <template v-if="canExport"><Button @click="() => exportContacts(visible, t)">
                <Download v-bind="icon" />{{ t("Export") }}
              </Button></template>
            <template v-if="canEdit"><Button variant="primary" @click="() => openSheet()"><UserRoundPlus v-bind="icon" />{{ t("Add contact") }}</Button></template>
          </template></PageHeader>
      <DataTable :label="t('Contacts')" :data="rows" :columns="columns" class="min-w-0 [--data-table-row-height:var(--fd-row-tall)]"
        :selectable="canEdit || canExport" v-bind="tableQuery.table" :selected="selected"
        @selected-change="(ids: string[]) => tableQuery.setSelected(ids.filter((id) => visibleIds.has(id)))">
        <DataTableToolbar :search-placeholder="t('Search contacts')" />
        <DataTableContent :row-labels="rowLabels" :column-labels="columnLabels" :empty-title="t('No contacts match')" :empty-description="t('Try another name or clear the filters.')">
          <template #row-actions="{ row }">
            <MenuItem value="open">
              <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, contactPath(row.id)))"><component :is="children" /></a></template>
              {{ t("View contact") }}
            </MenuItem>
            <MenuItem v-if="canEdit" value="edit" @click="openSheet(row)">{{ t("Edit contact") }}</MenuItem>
          </template>
        </DataTableContent>
        <DataTableBulkBar v-slot="{ selected: ids }" :labels="bulkLabels">
          <DataTableBulkAction v-if="canExport" :label="t('Export selected')" :aria-label="t('Export selected')" @click="exportContacts(chosen(ids), t)">
            <template #icon><Download v-bind="icon" /></template>
          </DataTableBulkAction>
          <template v-if="canEdit">
            <DataTableBulkAction :label="t('Activate')" :aria-label="t('Activate')" :disabled="!chosen(ids, 'inactive').length"
              @click="statusChange(chosen(ids, 'inactive').map((row) => row.id), 'active')">
              <template #icon><UserRoundCheck v-bind="icon" /></template>
            </DataTableBulkAction>
            <DataTableBulkAction :label="t('Deactivate')" :aria-label="t('Deactivate')" :disabled="!chosen(ids, 'active').length" @click="deactivating = chosen(ids, 'active')">
              <template #icon><UserRoundMinus v-bind="icon" /></template>
            </DataTableBulkAction>
          </template>
        </DataTableBulkBar>
        <DataTableFooter />
      </DataTable>
<template v-if="canEdit">
          <ContactSheet :contact="editing" :open="sheetOpen" @close="() => sheetOpen = false" @create="(contact) => router.navigate(contactPath(contact.id))" />
          <AlertDialog :open="!!deactivating" @open-change="(open) => { if (!open) deactivating = null }">
            <AlertDialogBackdrop />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {{ deactivating?.length === 1
                    ? fill(t("Deactivate {name}?"), { name: deactivating[0].name })
                    : fill(t("Deactivate {count} contacts?"), { count: count(deactivating?.length ?? 0, language) }) }}
                </AlertDialogTitle>
                <AlertDialogDescription>{{ t("These contacts will appear as inactive. You can activate them again from the contacts table.") }}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogClose>{{ t("Cancel") }}</AlertDialogClose>
                <Button variant="destructive" :data-agent-confirm='`Deactivates ${deactivating?.map((row) => row.name).join(", ") ?? ""}`' @click='() => { if (deactivating) statusChange(deactivating.map((row) => row.id), "inactive") }'>
                  {{ t("Deactivate") }}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </template>
    </div>
</template>
