<script setup lang="ts">
import { Mail, Pencil, ShieldCheck } from "@lucide/vue"
import { computed, mergeProps } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"

import { projectStatusName, STATUS } from "../dashboard-projects"
import { useDashboardFormat } from "../dashboard-widgets"
import { ErrorPage } from "../errors"
import { ago, fill } from "../format"
import { useLanguage, useT } from "../i18n"
import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "../kit"
import { linkProps, useRouter } from "../router"
import { can, me, useStore } from "../store"
import { boardPath, detailPath } from "../tasks"
import { Fact, Facts, memberTitle, Quiet, Section, useDataText } from "../team-kit"
import { roleBadge, userProfilePath } from "./profile-links"

const props = defineProps<{ id?: string }>()
const { state } = useStore()
const router = useRouter()
const t = useT()
const dt = useDataText()
const language = useLanguage()
const format = useDashboardFormat()
const self = computed(() => me(state))
const member = computed(() => props.id ? state.team.find((row) => row.id === props.id) : self.value)
const own = computed(() => member.value?.id === self.value?.id)
const role = computed(() => state.roles.find((row) => row.id === member.value?.role))
const tasks = computed(() => can(state, "tasks:read") && member.value ? state.tasks.filter((task) => task.assigneeIds.includes(member.value!.id)) : [])
const open = computed(() => tasks.value.filter((task) => task.status !== "done")
  .sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9")))
const done = computed(() => tasks.value.length - open.value.length)
const projects = computed(() => can(state, "projects:read") && member.value
  ? state.projects.filter((row) => row.leadId === member.value?.id || row.memberIds.includes(member.value!.id))
  : [])
const posts = computed(() => [
  ...state.feed.filter((entry) => entry.authorId === member.value?.id).map((entry) => ({
    id: entry.id, title: entry.title, at: entry.at, to: `/team/feed/${encodeURIComponent(entry.id)}`, kind: "Feed" as const,
  })),
  ...(can(state, "blog:read") ? state.posts.filter((post) => post.authorId === member.value?.id && post.status === "published").map((post) => ({
    id: post.id, title: post.title, at: post.publishedAt ?? post.updatedAt, to: `/team/blog/${encodeURIComponent(post.id)}`, kind: "Blog" as const,
  })) : []),
].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5))
const colleagues = computed(() => state.team.filter((row) => row.department === member.value?.department && row.id !== member.value?.id).slice(0, 6))
const editPath = computed(() => own.value ? "/settings/profile" : `/team/users/${encodeURIComponent(member.value?.id ?? "")}`)
</script>

<template>
  <ErrorPage v-if="!member" code="404" />
  <div v-else :class="pageStack">
    <PageHeader :title="member.name" :back="id ? { to: '/profiles/team', label: t('Team profile') } : undefined">
      <template #lead><PersonAvatar :person="member" size="lg" /></template>
      <template #badges>
        <Badge v-if="role" :variant="roleBadge(role.id)">{{ dt(role.name) }}</Badge>
        <Badge v-if="member.status !== 'active'" variant="outline">{{ t(member.status === 'invited' ? 'Invited' : 'Unverified') }}</Badge>
      </template>
      <template #description>{{ memberTitle(member, language) }}<template v-if="member.department"> · {{ dt(member.department) }}</template></template>
      <template #actions>
        <Button>
          <template #render="{ props: button, children }"><a v-bind="button" :href="`mailto:${member.email}`"><component :is="children" /></a></template>
          <Mail v-bind="icon" />{{ t("Email") }}
        </Button>
        <Button v-if="(own || can(state, 'team:write')) && router.canOpen(editPath)">
          <template #render="{ props: button, children }"><a v-bind="mergeProps(button, linkProps(router, editPath))"><component :is="children" /></a></template>
          <component :is="own ? Pencil : ShieldCheck" v-bind="icon" />{{ t(own ? "Edit profile" : "Manage access") }}
        </Button>
      </template>
    </PageHeader>

    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('About')">
          <p v-if="member.bio" class="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{{ member.bio }}</p>
          <Quiet v-else>{{ own ? t("Add a short bio in your profile settings so teammates know what you work on.") : fill(t("{name} hasn’t written a bio yet."), { name: member.name.split(" ")[0] }) }}</Quiet>
        </Section>
        <Section v-if="can(state, 'tasks:read')" :title="t('Open work')" :description="fill(t('{open} open · {done} done'), { open: format.number(open.length), done: format.number(done) })">
          <ul v-if="open.length" class="flex flex-col divide-y divide-border">
            <li v-for="task in open.slice(0, 6)" :key="task.id" class="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
              <InlineLink :to="detailPath(task, boardPath(task.boardId))" class="min-w-0 flex-1 truncate text-start font-medium">{{ task.title }}</InlineLink>
              <Badge variant="outline" class="shrink-0">{{ t(STATUS.find((item) => item.id === task.status)!.label) }}</Badge>
              <span class="w-24 shrink-0 text-end text-muted-foreground tabular-nums max-sm:hidden"><bdi v-if="task.dueAt">{{ format.day(task.dueAt) }}</bdi><template v-else>—</template></span>
            </li>
          </ul>
          <Quiet v-else>{{ t("Nothing open right now.") }}</Quiet>
        </Section>
        <Section :title="t('Recent posts')">
          <ul v-if="posts.length" class="flex flex-col gap-3">
            <li v-for="post in posts" :key="post.id" class="flex min-w-0 items-baseline gap-3 text-[13px]">
              <InlineLink :to="post.to" class="min-w-0 flex-1 truncate text-start">{{ post.title }}</InlineLink>
              <span class="shrink-0 text-muted-foreground">{{ t(post.kind) }} · <bdi>{{ ago(post.at, language) }}</bdi></span>
            </li>
          </ul>
          <Quiet v-else>{{ t("No posts yet.") }}</Quiet>
        </Section>
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section :title="t('Contact')">
          <Facts>
            <Fact :label="t('Email')"><a class="block truncate underline-offset-4 hover:underline" :title="member.email" :href="`mailto:${member.email}`"><bdi>{{ member.email }}</bdi></a></Fact>
            <Fact v-if="member.phone" :label="t('Phone')"><a class="underline-offset-4 hover:underline" :href="`tel:${member.phone}`"><bdi dir="ltr">{{ member.phone }}</bdi></a></Fact>
            <Fact v-if="member.timezone" :label="t('Timezone')"><bdi>{{ member.timezone }}</bdi></Fact>
            <Fact :label="t('Last active')"><bdi>{{ ago(member.lastActive, language) }}</bdi></Fact>
          </Facts>
        </Section>
        <Section v-if="can(state, 'projects:read')" :title="t('Projects')">
          <ul v-if="projects.length" class="flex flex-col gap-2.5">
            <li v-for="project in projects" :key="project.id" class="flex min-w-0 items-center gap-2.5 text-[13px]">
              <span aria-hidden="true" class="size-2 shrink-0 rounded-full" :style="{ background: project.color }" />
              <InlineLink :to="`/projects/${encodeURIComponent(project.id)}`" class="min-w-0 flex-1 truncate text-start">{{ project.name }}</InlineLink>
              <span class="shrink-0 text-muted-foreground">{{ project.leadId === member.id ? t("Lead") : t(projectStatusName[project.status]) }}</span>
            </li>
          </ul>
          <Quiet v-else>{{ t("Not on a project yet.") }}</Quiet>
        </Section>
        <Section v-if="member.department" :title="fill(t('Also in {department}'), { department: dt(member.department) })">
          <ul v-if="colleagues.length" class="flex flex-col gap-2.5">
            <li v-for="row in colleagues" :key="row.id" class="flex min-w-0 items-center gap-2.5 text-[13px]">
              <PersonAvatar :person="row" />
              <span class="flex min-w-0 flex-1 flex-col">
                <InlineLink :to="userProfilePath(row.id)" class="truncate text-start">{{ row.name }}</InlineLink>
                <span class="truncate text-[12px] text-muted-foreground">{{ dt(row.title) }}</span>
              </span>
            </li>
          </ul>
          <Quiet v-else>{{ t("No one else in this department yet.") }}</Quiet>
        </Section>
      </div>
    </div>
  </div>
</template>
