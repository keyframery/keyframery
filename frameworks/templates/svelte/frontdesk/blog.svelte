<script lang="ts">
  import { Plus } from "@lucide/svelte"
  import { DataTableReset, DataTableSearch, type DataTableColumnDef } from "$lib/components/keyframery/data-table"
  import TableFilters from "./table-filters.svelte"
  import { tableSearchLabels } from "./table-labels"
  import { parts } from "$lib/components/keyframery/data-table/parts"
  import { MenuItem } from "$lib/components/keyframery/menu"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"

  import { blogPath, postDate, postPath, postStatusName, postTags } from "./blog-kit"
  import PostStatusBadge from "./blog-post-status.svelte"
  import ScheduleDialog from "./blog-schedule.svelte"
  import UnpublishDialog from "./blog-unpublish.svelte"
  import type { Member, Post } from "./data"
  import { count, date } from "./format"
  import { useLanguage, useT, type Message } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"
  import TableContent from "./table-content.svelte"
  import DataTable from "./table.svelte"
  import { counted } from "./team-strings"

  type PostRow = Post & { author?: Member }
  const statuses = ["published", "scheduled", "draft"] as const
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const language = useLanguage()
  let editable = $derived(can(store.state, "blog:write"))
  let scheduling = $state.raw<Post | null>(null)
  let unpublishing = $state.raw<Post | null>(null)
  let view = $derived(statuses.find((status) => status === router.query.get("status")) ?? "all")
  let rows: PostRow[] = $derived(store.state.posts
    .filter((post) => view === "all" || post.status === view)
    .map((post) => ({ ...post, author: store.state.team.find((member) => member.id === post.authorId) })))
  const tally = (status: Post["status"]) => store.state.posts.filter((post) => post.status === status).length

  let columns: DataTableColumnDef<PostRow>[] = $derived([
    {
      id: "title", header: t("Post"), accessor: (post) => `${post.title} ${post.excerpt}`, sortValue: (post) => post.title,
      hideable: false, searchable: true, cell: titleCell,
    },
    { id: "status", header: t("Status"), accessor: (post) => post.status, hideBelow: "sm", cell: statusCell },
    { id: "author", header: t("Author"), accessor: (post) => post.author?.name ?? "", searchable: true, hideBelow: "lg", cell: authorCell },
    {
      id: "tags", header: t("Topic"), accessor: (post) => post.tags.join(", "), hideBelow: "md", cell: tagsCell,
      filter: { options: postTags.filter((tag) => store.state.posts.some((post) => post.tags.includes(tag))).map((tag) => ({ value: tag, label: t(tag) })) },
    },
    { id: "date", header: t("Date"), align: "end", accessor: postDate, hideBelow: "md", cell: dateCell },
  ])
</script>

{#snippet titleCell(post: PostRow)}
  <div class="flex max-w-[36rem] min-w-0 flex-col items-start gap-0.5 py-1">
    <InlineLink to={postPath(post.id)} class="text-start break-words whitespace-normal">{post.title}</InlineLink>
    <span class="line-clamp-1 text-xs whitespace-normal text-muted-foreground @max-[40rem]/data-table:hidden" dir="auto">{post.excerpt}</span>
    <span class="hidden @max-[30rem]/data-table:inline-flex"><PostStatusBadge status={post.status} /></span>
  </div>
{/snippet}
{#snippet statusCell(post: PostRow)}
  <PostStatusBadge status={post.status} />
{/snippet}
{#snippet authorCell(post: PostRow)}
  <span class="flex items-center gap-2 whitespace-nowrap"><PersonAvatar person={post.author} />{post.author?.name}</span>
{/snippet}
{#snippet tagsCell(post: PostRow)}
  <span class="whitespace-nowrap text-muted-foreground">{post.tags.map((tag) => t(tag as Message)).join(", ")}</span>
{/snippet}
{#snippet dateCell(post: PostRow)}
  <span class="flex flex-col items-end whitespace-nowrap">
    <bdi class="tabular-nums">{date(postDate(post), language())}</bdi>
    <span class="text-xs text-muted-foreground">{t(post.publishedAt ? "Published" : post.scheduledAt ? "Scheduled" : "Edited")}</span>
  </span>
{/snippet}
{#snippet createAction()}
  <LinkButton variant="primary" link={linkProps(router, `${blogPath}/new`)}><Plus {...icon} />{t("Create post")}</LinkButton>
{/snippet}
{#snippet rowActions(post: PostRow)}
  <MenuItem value="open" onclick={() => router.navigate(postPath(post.id))}>{t("Open post")}</MenuItem>
  {#if editable}
    <MenuItem value="edit" onclick={() => router.navigate(`${postPath(post.id)}/edit`)}>{t("Edit post")}</MenuItem>
    {#if post.status !== "published"}
      <MenuItem value="publish" data-agent-confirm={`Publishes “${post.title}” now`} onclick={() => store.actions.publishPost(post.id)}>{t("Publish now")}</MenuItem>
    {/if}
    {#if post.status === "draft"}
      <MenuItem value="schedule" onclick={() => { scheduling = post }}>{t("Schedule…")}</MenuItem>
    {:else}
      <MenuItem value="unpublish" destructive onclick={() => { unpublishing = post }}>{post.status === "published" ? t("Unpublish") : t("Cancel schedule")}</MenuItem>
    {/if}
  {/if}
{/snippet}

<div class={pageStack}>
  <PageHeader title={t("Blog")} description={t("Updates and guides for the clinics that use Larkspur.")} actions={editable ? createAction : undefined} />
  <div class="flex min-w-0 flex-col gap-3">
    <SegmentedControl aria-label={t("Post status")} value={view} class="self-start max-sm:[--segmented-control-item-padding:0.5rem]"
      onValueChange={(next) => { if (next) router.setQuery({ status: next === "all" ? null : next }, { replace: false }) }}>
      <SegmentedControlItem value="all">{t("All")} <span class="tabular-nums text-muted-foreground">{count(store.state.posts.length, language())}</span></SegmentedControlItem>
      {#each statuses as status}
        <SegmentedControlItem value={status}>{t(postStatusName[status])} <span class="tabular-nums text-muted-foreground">{count(tally(status), language())}</span></SegmentedControlItem>
      {/each}
    </SegmentedControl>
    {#key view}
      <DataTable data={rows} {columns} label={t("Posts")} selectable={false} defaultSort={{ id: "date", direction: "descending" }}
        class="[--data-table-row-height:var(--fd-row-tall,3.75rem)]" defaultPageSize={20}>
        <parts.Toolbar class="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
          <DataTableSearch placeholder={t("Search posts")} labels={tableSearchLabels(t, t.language)} />
          <TableFilters />
          <DataTableReset>{t("Reset")}</DataTableReset>
          <span class="ms-auto text-[13px] text-muted-foreground">{counted(t, rows.length, "{count} post", "{count} posts")}</span>
        </parts.Toolbar>
        <TableContent emptyTitle={t("No posts match")} emptyDescription={t("Try another search or clear the filters.")} {rowActions} />
      </DataTable>
    {/key}
  </div>
  {#if scheduling}<ScheduleDialog post={scheduling} close={() => { scheduling = null }} />{/if}
  {#if unpublishing}<UnpublishDialog post={unpublishing} close={() => { unpublishing = null }} />{/if}
</div>
