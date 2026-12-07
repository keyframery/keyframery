<script lang="ts">
  import { LayoutGrid, List, UserPlus } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { DataTableEmpty, DataTableFilters, DataTableReset, DataTableSearch, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

  import type { Member } from "./data"
  import { ago, count } from "./format"
  import { translate, useLanguage } from "./i18n"
  import { memberTitle } from "./team-kit"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { countKey, usePeopleT } from "./people-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import TableContent from "./table-content.svelte"
  import TableFooter from "./table-footer.svelte"
  import TableToolbar from "./table-toolbar.svelte"
  import DataTable from "./table.svelte"
  import UserStatus from "./user-status.svelte"
  import { userPath, usersPath } from "./users-paths"

  type UserRow = Member & { roleName: string }

  const store = useStore()
  const router = useRouter()
  const t = usePeopleT()
  const language = useLanguage()
  const statuses = { active: "Active", invited: "Invited", unverified: "Unverified" } as const
  const pageSizes = [12, 24, 48]
  const getRowId = (row: UserRow) => row.id

  let cards = $derived(router.query.get("view") === "cards")
  let rows: UserRow[] = $derived(store.state.team.map((member) => ({
    ...member,
    roleName: translate(language(), store.state.roles.find((role) => role.id === member.role)?.name ?? "Role"),
  })))
  let filters = $derived({
    role: router.query.get("role")?.split(",").filter(Boolean) ?? [],
    status: router.query.get("status")?.split(",").filter(Boolean) ?? [],
  })
  let sortKey = $derived(router.query.get("sort"))
  let sort = $derived(sortKey ? { id: sortKey.replace(/^-/, ""), direction: sortKey.startsWith("-") ? "descending" as const : "ascending" as const } : null)
  let hiddenColumns = $derived(router.query.get("hide")?.split(",").filter(Boolean) ?? [])

  let columns: DataTableColumnDef<UserRow>[] = $derived([
    { id: "name", header: t("User"), searchable: true, hideable: false,
      accessor: (row) => `${row.name} ${row.email}`, sortValue: (row) => row.name, cell: nameCell },
    { id: "role", header: t("Role"), hideBelow: "sm", sortValue: (row) => row.roleName,
      filter: { title: t("Role"), options: store.state.roles.map((role) => ({ value: role.id, label: translate(language(), role.name) })) }, cell: roleCell },
    { id: "department", header: t("Department"), searchable: true, hideBelow: "md", cell: departmentCell },
    { id: "status", header: t("Status"),
      filter: { title: t("Status"), options: Object.entries(statuses).map(([value, label]) => ({ value, label: t(label) })) }, cell: statusCell },
    { id: "lastActive", header: t("Last active"), align: "end", hideBelow: "lg", cell: lastActiveCell },
  ])
</script>

{#snippet nameCell(row: UserRow)}
  <div class="flex min-w-0 items-center gap-2.5">
    <PersonAvatar person={row} size="md" />
    <div class="flex min-w-0 flex-col items-start">
      <InlineLink to={userPath(row.id)} class="max-w-full [&>span]:truncate">{row.name}</InlineLink>
      <span class="max-w-full truncate text-xs text-muted-foreground" dir="ltr">{row.email}</span>
    </div>
  </div>
{/snippet}
{#snippet roleCell(row: UserRow)}<Badge variant="outline">{row.roleName}</Badge>{/snippet}
{#snippet departmentCell(row: UserRow)}<span class="text-muted-foreground">{row.department ? translate(language(), row.department) : "—"}</span>{/snippet}
{#snippet statusCell(row: UserRow)}<UserStatus status={row.status} />{/snippet}
{#snippet lastActiveCell(row: UserRow)}
  <span class="text-muted-foreground">{row.status === "invited" ? "—" : ago(row.lastActive, language())}</span>
{/snippet}
{#snippet view()}
  <SegmentedControl aria-label={t("User view")} value={cards ? "cards" : "table"}
    onValueChange={(value) => router.setQuery({ view: value === "cards" ? "cards" : null })}
    class="[--segmented-control-height:1.5rem]">
    <SegmentedControlItem value="table" aria-label={t("Table view")}><List {...icon} /></SegmentedControlItem>
    <SegmentedControlItem value="cards" aria-label={t("Cards view")}><LayoutGrid {...icon} /></SegmentedControlItem>
  </SegmentedControl>
{/snippet}

<div class={pageStack}>
  {#snippet description()}
    <bdi>{t(countKey(rows.length, "1 member", "{count} members"), { count: count(rows.length, language()) })} · {t("{count} active in {workspace}", { count: rows.filter((row) => row.status === "active").length, workspace: store.state.settings.name })}</bdi>
  {/snippet}
  {#snippet actions()}
    <LinkButton variant="primary" link={linkProps(router, `${usersPath}/new`)}><UserPlus {...icon} />{t("Create user")}</LinkButton>
  {/snippet}
  <PageHeader title={t("Users")} {description} actions={router.canOpen(`${usersPath}/new`) ? actions : undefined} />
  <DataTable label={t("Users")} data={rows} {columns} selectable={false} {getRowId}
    search={router.query.get("q") ?? ""} onSearchChange={(q) => router.setQuery({ q, page: null })}
    {filters} onFiltersChange={(next) => router.setQuery({ role: next.role?.join(",") ?? null, status: next.status?.join(",") ?? null, page: null })}
    {sort} onSortChange={(next) => router.setQuery({ sort: next ? `${next.direction === "descending" ? "-" : ""}${next.id}` : null, page: null })}
    {hiddenColumns} onHiddenColumnsChange={(next) => router.setQuery({ hide: next.join(",") })}
    page={Math.max(1, Number(router.query.get("page")) || 1)}
    onPageChange={(next, details) => {
      if (details.reason !== "filter-change" && details.reason !== "page-size-change") router.setQuery({ page: next > 1 ? String(next) : null })
    }}
    pageSize={pageSizes.find((size) => size === Number(router.query.get("size"))) ?? 12}
    onPageSizeChange={(next) => router.setQuery({ size: next === 12 ? null : String(next), page: null })}
    defaultPageSize={12} {pageSizes} class="[--data-table-row-height:var(--fd-row-tall)]">
    {#if cards}
      <div class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
        <DataTableSearch placeholder={t("Search people…")} />
        <DataTableFilters />
        <DataTableReset />
        <div class="ms-auto">{@render view()}</div>
      </div>
      <parts.Content>
        {#snippet children({ entries })}
          {#if entries.length}
            <div class="grid gap-[var(--fd-gap)] @min-[33rem]/data-table:grid-cols-2 @min-[52rem]/data-table:grid-cols-3">
              {#each entries as entry (entry.id)}
                {@const user = entry.row as UserRow}
                <Card class="gap-3">
                  <CardHeader class="flex min-w-0 items-center gap-3">
                    <PersonAvatar person={user} size="lg" />
                    <div class="min-w-0">
                      <CardTitle>
                        {#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
                        <InlineLink to={userPath(user.id)} class="text-[15px]">{user.name}</InlineLink>
                      </CardTitle>
                      <CardDescription class="truncate">{user.title ? memberTitle(user, language()) : user.roleName}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p class="truncate text-[13px] text-muted-foreground" dir="ltr" style:text-align="start">{user.email}</p>
                  </CardContent>
                  <CardFooter class="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-3">
                    <Badge variant="outline">{user.roleName}</Badge><UserStatus status={user.status} />
                  </CardFooter>
                </Card>
              {/each}
            </div>
          {:else}
            <div class="rounded-[14px] border border-border"><DataTableEmpty title={t("No users match")} /></div>
          {/if}
        {/snippet}
      </parts.Content>
    {:else}
      <TableToolbar searchPlaceholder={t("Search people…")} children={view} />
      <TableContent emptyTitle={t("No users match")} emptyDescription={t("Try another name or clear the filters.")} />
    {/if}
    <TableFooter label={t("users")} />
  </DataTable>
</div>
