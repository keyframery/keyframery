"use client"

import { Plus } from "lucide-react"
import * as React from "react"

import { DataTableToolbar as ToolbarRoot } from "@/components/primitives/data-table"
import { Button } from "@/components/ui/button"
import { DataTableContent, DataTableFilters, DataTableReset, DataTableSearch, type DataTableColumnDef } from "@/components/ui/data-table"
import { DataTable } from "./table"
import { MenuItem } from "@/components/ui/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/ui/segmented-control"

import { blogPath, postDate, PostStatusBadge, postPath, postStatusName, postTags, ScheduleDialog, UnpublishDialog } from "./blog-kit"
import { PostEditorPage, PostPage } from "./blog-post"
import type { Member, Post } from "./data"
import { useDashboardFormat } from "./dashboard-widgets"
import type { Message } from "./i18n"
import { useT } from "./i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
import { linkProps, useRouter, type RouteDef } from "./router"
import { can, useStore } from "./store"
import { counted } from "./team-strings"

export const blogRoutes: RouteDef[] = [
  { pattern: blogPath, title: "Blog", permission: "blog:read", render: () => <BlogPage /> },
  {
    pattern: `${blogPath}/new`, title: "Create post", permission: "blog:write",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Create post" }],
    render: () => <PostEditorPage key="new" />,
  },
  {
    pattern: `${blogPath}/:id/edit`, title: "Edit post", permission: "blog:write",
    crumbs: ({ params }) => [{ label: "Blog", to: blogPath }, { label: "Post", to: postPath(params.id) }, { label: "Edit post" }],
    render: ({ params }) => <PostEditorPage key={params.id} id={params.id} />,
  },
  {
    pattern: `${blogPath}/:id`, title: "Post", permission: "blog:read",
    crumbs: () => [{ label: "Blog", to: blogPath }, { label: "Post" }],
    render: ({ params }) => <PostPage key={params.id} id={params.id} />,
  },
]

type PostRow = Post & { author?: Member }
const statuses = ["all", "published", "scheduled", "draft"] as const
type StatusView = (typeof statuses)[number]

function BlogPage() {
  const { state, actions } = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const editable = can(state, "blog:write")
  const [scheduling, setScheduling] = React.useState<Post | null>(null)
  const [unpublishing, setUnpublishing] = React.useState<Post | null>(null)
  const requested = router.query.get("status")
  const view: StatusView = statuses.find((status) => status === requested) ?? "all"

  const rows = React.useMemo<PostRow[]>(() => state.posts
    .filter((post) => view === "all" || post.status === view)
    .map((post) => ({ ...post, author: state.team.find((member) => member.id === post.authorId) })), [state.posts, state.team, view])
  const tally = (status: Post["status"]) => state.posts.filter((post) => post.status === status).length

  const columns = React.useMemo<DataTableColumnDef<PostRow>[]>(() => [
    {
      id: "title", header: t("Post"), accessor: (post) => `${post.title} ${post.excerpt}`, sortValue: (post) => post.title,
      hideable: false, searchable: true,
      cell: (post) => (
        <div className="flex max-w-[36rem] min-w-0 flex-col items-start gap-0.5 py-1">
          <InlineLink to={postPath(post.id)} className="text-start break-words whitespace-normal">{post.title}</InlineLink>
          <span className="line-clamp-1 text-xs whitespace-normal text-muted-foreground @max-[40rem]/data-table:hidden" dir="auto">{post.excerpt}</span>
          <span className="hidden @max-[30rem]/data-table:inline-flex"><PostStatusBadge status={post.status} /></span>
        </div>
      ),
    },
    {
      id: "status", header: t("Status"), accessor: (post) => post.status, hideBelow: "sm",
      cell: (post) => <PostStatusBadge status={post.status} />,
    },
    {
      id: "author", header: t("Author"), accessor: (post) => post.author?.name ?? "", searchable: true, hideBelow: "lg",
      cell: (post) => <span className="flex items-center gap-2 whitespace-nowrap"><PersonAvatar person={post.author} />{post.author?.name}</span>,
    },
    {
      id: "tags", header: t("Topic"), accessor: (post) => post.tags.join(", "), hideBelow: "md",
      filter: { options: postTags.filter((tag) => state.posts.some((post) => post.tags.includes(tag))).map((tag) => ({ value: tag, label: t(tag) })) },
      cell: (post) => <span className="whitespace-nowrap text-muted-foreground">{post.tags.map((tag) => t(tag as Message)).join(", ")}</span>,
    },
    {
      id: "date", header: t("Date"), align: "end", accessor: (post) => postDate(post), hideBelow: "md",
      cell: (post) => (
        <span className="flex flex-col items-end whitespace-nowrap">
          <bdi className="tabular-nums">{format.date(postDate(post))}</bdi>
          <span className="text-xs text-muted-foreground">{t(post.publishedAt ? "Published" : post.scheduledAt ? "Scheduled" : "Edited")}</span>
        </span>
      ),
    },
  ], [format, state.posts, t])

  return (
    <div className={pageStack}>
      <PageHeader
        title={t("Blog")}
        description={t("Updates and guides for the clinics that use Larkspur.")}
        actions={editable && (
          <Button variant="primary" render={<a {...linkProps(router, `${blogPath}/new`)} />}>
            <Plus {...icon} />{t("Create post")}
          </Button>
        )}
      />
      <div className="flex min-w-0 flex-col gap-3">
        <SegmentedControl
          aria-label={t("Post status")} value={view} className="self-start max-sm:[--segmented-control-item-padding:0.5rem]"
          onValueChange={(next) => { if (next) router.setQuery({ status: next === "all" ? null : next }, { replace: false }) }}
        >
          <SegmentedControlItem value="all">{t("All")} <span className="tabular-nums text-muted-foreground">{format.number(state.posts.length)}</span></SegmentedControlItem>
          {(["published", "scheduled", "draft"] as const).map((status) => (
            <SegmentedControlItem key={status} value={status}>{t(postStatusName[status])} <span className="tabular-nums text-muted-foreground">{format.number(tally(status))}</span></SegmentedControlItem>
          ))}
        </SegmentedControl>
        <DataTable<PostRow>
          key={view}
          data={rows} columns={columns} label={t("Posts")} selectable={false}
          defaultSort={{ id: "date", direction: "descending" }}
          className="[--data-table-row-height:var(--fd-row-tall,3.75rem)]"
          defaultPageSize={20}
        >
          <ToolbarRoot className="flex flex-wrap items-center gap-2 [--filter-height:var(--data-table-control,2rem)]">
            <DataTableSearch placeholder={t("Search posts")} />
            <DataTableFilters />
            <DataTableReset>{t("Reset")}</DataTableReset>
            <span className="ms-auto text-[13px] text-muted-foreground">{counted(t, rows.length, "{count} post", "{count} posts")}</span>
          </ToolbarRoot>
          <DataTableContent
            emptyTitle={t("No posts match")}
            emptyDescription={t("Try another search or clear the filters.")}
            rowActions={((post: PostRow) => <>
              <MenuItem value="open" onClick={() => router.navigate(postPath(post.id))}>{t("Open post")}</MenuItem>
              {editable && <MenuItem value="edit" onClick={() => router.navigate(`${postPath(post.id)}/edit`)}>{t("Edit post")}</MenuItem>}
              {editable && post.status !== "published" && <MenuItem value="publish" data-agent-confirm={`Publishes “${post.title}” now`} onClick={() => actions.publishPost(post.id)}>{t("Publish now")}</MenuItem>}
              {editable && post.status === "draft" && <MenuItem value="schedule" onClick={() => setScheduling(post)}>{t("Schedule…")}</MenuItem>}
              {editable && post.status !== "draft" && <MenuItem value="unpublish" destructive onClick={() => setUnpublishing(post)}>{post.status === "published" ? t("Unpublish") : t("Cancel schedule")}</MenuItem>}
            </>) as (row: never) => React.ReactNode}
          />
        </DataTable>
      </div>
      {scheduling && <ScheduleDialog post={scheduling} close={() => setScheduling(null)} />}
      {unpublishing && <UnpublishDialog post={unpublishing} open onOpenChange={(open) => { if (!open) setUnpublishing(null) }} />}
    </div>
  )
}
