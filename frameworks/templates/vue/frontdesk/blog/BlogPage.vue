<script setup lang="ts">
import { Plus } from "@lucide/vue"
import { computed, h, mergeProps, ref } from "vue"

import { Button } from "@/components/keyframery/button"
import { DataTable, DataTableContent, type DataTableColumnDef } from "@/components/keyframery/data-table"
import { MenuItem } from "@/components/keyframery/menu"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"

import type { Member, Post } from "../data"
import { useDashboardFormat } from "../dashboard-widgets"
import { useT, type Message } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, useStore } from "../store"
import { DataTableToolbar, useTableColumnLabels, useTableRowLabels } from "../table"
import { counted } from "../team-strings"
import PostStatusBadge from "./PostStatusBadge.vue"
import ScheduleDialog from "./ScheduleDialog.vue"
import UnpublishDialog from "./UnpublishDialog.vue"
import { blogPath, postDate, postPath, postStatusName, postTags } from "./post-data"

const { state, actions } = useStore()
const router = useRouter()
const t = useT()
const format = useDashboardFormat()
const labels = useTableColumnLabels()
const rowLabels = useTableRowLabels()
const editable = computed(() => can(state, "blog:write"))
const scheduling = ref<Post | null>(null)
const unpublishing = ref<Post | null>(null)
const statuses = ["published", "scheduled", "draft"] as const
const view = computed(() => statuses.find((status) => status === router.query.get("status")) ?? "all")
type PostRow = Post & { author?: Member }
const rows = computed<PostRow[]>(() => state.posts.filter((post) => view.value === "all" || post.status === view.value)
  .map((post) => ({ ...post, author: state.team.find((member) => member.id === post.authorId) })))
const tally = (status: Post["status"]) => state.posts.filter((post) => post.status === status).length
const columns = computed<DataTableColumnDef<PostRow>[]>(() => [
  {
    id: "title", header: t("Post"), accessor: (post) => `${post.title} ${post.excerpt}`, sortValue: (post) => post.title,
    hideable: false, searchable: true,
    cell: (post) => h("div", { class: "flex max-w-[36rem] min-w-0 flex-col items-start gap-0.5 py-1" }, [
      h(InlineLink, { to: postPath(post.id), class: "text-start break-words whitespace-normal" }, () => post.title),
      h("span", { class: "line-clamp-1 text-xs whitespace-normal text-muted-foreground @max-[40rem]/data-table:hidden", dir: "auto" }, post.excerpt),
      h("span", { class: "hidden @max-[30rem]/data-table:inline-flex" }, [h(PostStatusBadge, { status: post.status })]),
    ]),
  },
  { id: "status", header: t("Status"), accessor: (post) => post.status, hideBelow: "sm", cell: (post) => h(PostStatusBadge, { status: post.status }) },
  {
    id: "author", header: t("Author"), accessor: (post) => post.author?.name ?? "", searchable: true, hideBelow: "lg",
    cell: (post) => h("span", { class: "flex items-center gap-2 whitespace-nowrap" }, [h(PersonAvatar, { person: post.author }), post.author?.name]),
  },
  {
    id: "tags", header: t("Topic"), accessor: (post) => post.tags.join(", "), hideBelow: "md",
    filter: { options: postTags.filter((tag) => state.posts.some((post) => post.tags.includes(tag))).map((tag) => ({ value: tag, label: t(tag) })) },
    cell: (post) => h("span", { class: "whitespace-nowrap text-muted-foreground" }, post.tags.map((tag) => t(tag as Message)).join(", ")),
  },
  {
    id: "date", header: t("Date"), align: "end", accessor: postDate, hideBelow: "md",
    cell: (post) => h("span", { class: "flex flex-col items-end whitespace-nowrap" }, [
      h("bdi", { class: "tabular-nums" }, format.date(postDate(post))),
      h("span", { class: "text-xs text-muted-foreground" }, t(post.publishedAt ? "Published" : post.scheduledAt ? "Scheduled" : "Edited")),
    ]),
  },
])
</script>

<template>
  <div :class="pageStack">
    <PageHeader :title="t('Blog')" :description="t('Updates and guides for the clinics that use Larkspur.')">
      <template v-if="editable" #actions>
        <Button variant="primary">
          <template #render="{ props, children }"><a v-bind="mergeProps(props, linkProps(router, `${blogPath}/new`))"><component :is="children" /></a></template>
          <Plus v-bind="icon" />{{ t("Create post") }}
        </Button>
      </template>
    </PageHeader>
    <div class="flex min-w-0 flex-col gap-3">
      <SegmentedControl :aria-label="t('Post status')" :value="view" class="self-start max-sm:[--segmented-control-item-padding:0.5rem]"
        @value-change="(next) => { if (typeof next === 'string') router.setQuery({ status: next === 'all' ? null : next }, { replace: false }) }">
        <SegmentedControlItem value="all">{{ t("All") }} <span class="tabular-nums text-muted-foreground">{{ format.number(state.posts.length) }}</span></SegmentedControlItem>
        <SegmentedControlItem v-for="status in statuses" :key="status" :value="status">{{ t(postStatusName[status]) }} <span class="tabular-nums text-muted-foreground">{{ format.number(tally(status)) }}</span></SegmentedControlItem>
      </SegmentedControl>
      <DataTable :key="view" :data="rows" :columns="columns" :label="t('Posts')" :selectable="false" :default-sort="{ id: 'date', direction: 'descending' }"
        :default-page-size="20" class="[--data-table-row-height:var(--fd-row-tall,3.75rem)]">
        <DataTableToolbar :search-placeholder="t('Search posts')" :show-view="false">
          <span class="text-[13px] text-muted-foreground">{{ counted(t, rows.length, "{count} post", "{count} posts") }}</span>
        </DataTableToolbar>
        <DataTableContent :row-labels="rowLabels" :empty-title="t('No posts match')" :empty-description="t('Try another search or clear the filters.')" :column-labels="labels">
          <template #row-actions="{ row }">
            <MenuItem value="open" @click="router.navigate(postPath(row.id))">{{ t("Open post") }}</MenuItem>
            <MenuItem v-if="editable" value="edit" @click="router.navigate(`${postPath(row.id)}/edit`)">{{ t("Edit post") }}</MenuItem>
            <MenuItem v-if="editable && row.status !== 'published'" value="publish" :data-agent-confirm="`Publishes “${row.title}” now`" @click="actions.publishPost(row.id)">{{ t("Publish now") }}</MenuItem>
            <MenuItem v-if="editable && row.status === 'draft'" value="schedule" @click="scheduling = row">{{ t("Schedule…") }}</MenuItem>
            <MenuItem v-if="editable && row.status !== 'draft'" value="unpublish" destructive @click="unpublishing = row">{{ t(row.status === "published" ? "Unpublish" : "Cancel schedule") }}</MenuItem>
          </template>
        </DataTableContent>
      </DataTable>
    </div>
    <ScheduleDialog v-if="scheduling" :post="scheduling" @close="scheduling = null" />
    <UnpublishDialog v-if="unpublishing" :post="unpublishing" :open="true" @update:open="(open) => { if (!open) unpublishing = null }" />
  </div>
</template>
