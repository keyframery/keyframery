<script lang="ts">
  import { Plus } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import type { DataTableColumnDef } from "$lib/components/keyframery/data-table"

  import { activityContext, activityTypes, activityUrl, kindsIn, recordUrl } from "./crm-activity"
  import ActivityDialog from "./crm-activity-dialog.svelte"
  import ActivityType from "./crm-activity-type.svelte"
  import { counted, fill } from "./crm-strings"
  import type { Activity } from "./data"
  import { date } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import DataTable from "./table.svelte"

  type Row = Activity & ReturnType<typeof activityContext>
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  const getRowId = (row: Row) => row.id
  const pageSizes = [10, 20, 50]
  let workspace = $derived(store.state)
  let write = $derived(can(workspace, "crm:write"))
  let log = $derived(write && router.query.get("log") === "1")
  let rows = $derived(workspace.activities.map((activity) => ({ ...activity, ...activityContext(workspace, activity) })))
  let columns = $derived<DataTableColumnDef<Row>[]>([
    {
      id: "activity", header: t("Activity"), accessor: (row) => `${row.title} ${row.body} ${t(activityTypes[row.type].label)}`,
      sortValue: (row) => row.title, searchable: true, hideable: false, cell: activityCell,
    },
    { id: "type", header: t("Type"), accessor: (row) => row.type, filter: { options: kindsIn(t) }, hideBelow: "md", cell: typeCell },
    {
      id: "related", header: t("Related to"), accessor: (row) => [row.deal?.name, row.contact?.name, row.company?.name].filter(Boolean).join(" "),
      searchable: true, hideBelow: "lg", cell: relatedCell,
    },
    {
      id: "owner", header: t("Logged by"), accessor: (row) => row.owner?.name ?? "", searchable: true, hideBelow: "md", cell: ownerCell,
    },
    { id: "date", header: t("Logged"), accessor: (row) => row.createdAt, align: "end", cell: dateCell },
  ])
</script>

{#snippet activityCell(row: Row)}
  {@const Glyph = activityTypes[row.type].icon}
  <div class="flex min-w-0 items-center gap-2.5">
    <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-muted/70 text-muted-foreground"><Glyph {...icon} /></span>
    <span class="flex min-w-0 flex-col">
      <InlineLink to={activityUrl(row.id)} class="max-w-full justify-start truncate text-start">{row.title}</InlineLink>
      <span class="truncate text-[12px] text-muted-foreground">{row.company?.name ?? t(activityTypes[row.type].label)}</span>
    </span>
  </div>
{/snippet}
{#snippet typeCell(row: Row)}<ActivityType type={row.type} />{/snippet}
{#snippet relatedCell(row: Row)}
  {#if row.deal}<InlineLink to={recordUrl("deals", row.deal.id)}>{row.deal.name}</InlineLink>
  {:else if row.contact}<InlineLink to={recordUrl("contacts", row.contact.id)}>{row.contact.name}</InlineLink>
  {:else if row.company}<InlineLink to={recordUrl("companies", row.company.id)}>{row.company.name}</InlineLink>
  {:else}<span class="text-muted-foreground">—</span>{/if}
{/snippet}
{#snippet ownerCell(row: Row)}
  {#if row.owner}<span class="flex items-center gap-2"><PersonAvatar person={row.owner} />{row.owner.name}</span>{:else}—{/if}
{/snippet}
{#snippet dateCell(row: Row)}<time datetime={row.createdAt} class="whitespace-nowrap tabular-nums">{date(row.createdAt, language())}</time>{/snippet}
{#snippet logAction()}<Button variant="primary" onclick={() => router.setQuery({ log: "1" })}><Plus {...icon} />{t("Log activity")}</Button>{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Activities")} actions={write ? logAction : undefined}>
    {#snippet description()}<bdi>{fill(t("{activities} · Calls, meetings and notes"), { activities: counted(t, rows.length, "{count} activity", "{count} activities") })}</bdi>{/snippet}
  </PageHeader>
  <DataTable label={t("Activities")} {columns} data={rows} {getRowId} selectable={false}
    defaultSort={{ id: "date", direction: "descending" }} defaultPageSize={10} {pageSizes}
    searchPlaceholder={t("Search activities…")} emptyTitle={t("No activities found")}
    emptyDescription={t("Try another search or clear the filters.")}
    class="[--data-table-row-height:var(--fd-row-tall,3.5rem)]" />
  {#if log}<ActivityDialog close={() => router.setQuery({ log: null, company: null, contact: null, deal: null })} />{/if}
</div>
