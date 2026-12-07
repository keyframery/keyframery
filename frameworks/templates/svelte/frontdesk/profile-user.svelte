<script lang="ts">
  import { Mail, Pencil, ShieldCheck } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"

  import { projectStatusName, STATUS } from "./dashboard-projects"
  import { ErrorPage } from "./errors"
  import { entryPath, userPath } from "./feed-kit"
  import { postPath } from "./blog-kit"
  import { ago, count, day } from "./format"
  import { useLanguage, useT, type Message } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, me, useStore } from "./store.svelte"
  import { boardPath, taskPath } from "./tasks-paths"
  import { Fact, Facts, memberTitle, Quiet, Section, useDataText } from "./team-kit"
  import { fill } from "./team-strings"

  let { id }: { id?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const dt = useDataText()
  const language = useLanguage()
  const statusNames = new Map(STATUS.map((status) => [status.id, status.label]))
  let self = $derived(me(store.state))
  let member = $derived(id ? store.state.team.find((row) => row.id === id) : self)
  let own = $derived(member?.id === self?.id)
  let role = $derived(store.state.roles.find((row) => row.id === member?.role))
  let seesTasks = $derived(can(store.state, "tasks:read"))
  let seesProjects = $derived(can(store.state, "projects:read"))
  let seesBlog = $derived(can(store.state, "blog:read"))
  let assigned = $derived(seesTasks && member ? store.state.tasks.filter((task) => task.assigneeIds.includes(member!.id)) : [])
  let openTasks = $derived(assigned.filter((task) => task.status !== "done"))
  let tasks = $derived([...openTasks].sort((a, b) => (a.dueAt ?? "9").localeCompare(b.dueAt ?? "9")).slice(0, 6))
  let projects = $derived(seesProjects && member ? store.state.projects.filter((project) => project.leadId === member!.id || project.memberIds.includes(member!.id)) : [])
  let posts = $derived([
    ...store.state.feed.filter((entry) => entry.authorId === member?.id).map((entry) => ({ id: entry.id, title: entry.title, at: entry.at, to: entryPath(entry.id), kind: "Feed" as Message })),
    ...store.state.posts.filter((post) => seesBlog && post.authorId === member?.id && post.status === "published").map((post) => ({ id: post.id, title: post.title, at: post.publishedAt ?? post.updatedAt, to: postPath(post.id), kind: "Blog" as Message })),
  ].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5))
  let colleagues = $derived(store.state.team.filter((row) => row.department === member?.department && row.id !== member?.id).slice(0, 6))
</script>

{#if member}
  {@const person = member}
  <div class={pageStack}>
    <PageHeader back={id ? { to: "/profiles/team", label: t("Team profile") } : undefined} title={person.name}
      description={person.department ? `${memberTitle(person, language())} · ${dt(person.department)}` : memberTitle(person, language())}>
      {#snippet lead()}<PersonAvatar person={person} size="lg" />{/snippet}
      {#snippet badges()}
        {#if role}<Badge variant={role.id === "owner" || role.id === "admin" ? "default" : "secondary"}>{dt(role.name)}</Badge>{/if}
        {#if person.status !== "active"}<Badge variant="outline">{t(person.status === "invited" ? "Invited" : "Unverified")}</Badge>{/if}
      {/snippet}
      {#snippet actions()}
        <Button>
          {#snippet render({ props, state, children })}<a {...props} href={`mailto:${person.email}`}>{@render children?.(state)}</a>{/snippet}
          <Mail {...icon} />{t("Email")}
        </Button>
        {#if own && router.canOpen("/settings/profile")}
          <LinkButton link={linkProps(router, "/settings/profile")}><Pencil {...icon} />{t("Edit profile")}</LinkButton>
        {/if}
        {#if !own && can(store.state, "team:write") && router.canOpen(`/team/users/${person.id}`) && router.isReady(`/team/users/${person.id}`)}
          <LinkButton link={linkProps(router, `/team/users/${encodeURIComponent(person.id)}`)}><ShieldCheck {...icon} />{t("Manage access")}</LinkButton>
        {/if}
      {/snippet}
    </PageHeader>
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("About")}>
          {#if person.bio}<p class="max-w-[68ch] text-[14px] leading-relaxed text-pretty" dir="auto">{person.bio}</p>
          {:else}<Quiet>{own ? t("Add a short bio in your profile settings so teammates know what you work on.") : fill(t("{name} hasn’t written a bio yet."), { name: person.name.split(" ")[0] })}</Quiet>{/if}
        </Section>
        {#if seesTasks}
          <Section title={t("Open work")} description={fill(t("{open} open · {done} done"), { open: count(openTasks.length, language()), done: count(assigned.length - openTasks.length, language()) })}>
            {#if tasks.length}
              <ul class="flex flex-col divide-y divide-border">
                {#each tasks as task (task.id)}
                  <li class="flex min-w-0 items-center gap-3 py-2.5 text-[13px] first:pt-0 last:pb-0">
                    <InlineLink to={taskPath(task, boardPath(task.boardId))} class="min-w-0 flex-1 truncate text-start font-medium">{task.title}</InlineLink>
                    <Badge variant="outline" class="shrink-0">{t(statusNames.get(task.status) ?? "Task")}</Badge>
                    <span class="w-24 shrink-0 text-end text-muted-foreground tabular-nums max-sm:hidden">{#if task.dueAt}<bdi>{day(task.dueAt, language())}</bdi>{:else}—{/if}</span>
                  </li>
                {/each}
              </ul>
            {:else}<Quiet>{t("Nothing open right now.")}</Quiet>{/if}
          </Section>
        {/if}
        <Section title={t("Recent posts")}>
          {#if posts.length}
            <ul class="flex flex-col gap-3">
              {#each posts as post (post.id)}
                <li class="flex min-w-0 items-baseline gap-3 text-[13px]">
                  <InlineLink to={post.to} class="min-w-0 flex-1 truncate text-start">{post.title}</InlineLink>
                  <span class="shrink-0 text-muted-foreground">{t(post.kind)} · <bdi>{ago(post.at, language())}</bdi></span>
                </li>
              {/each}
            </ul>
          {:else}<Quiet>{t("No posts yet.")}</Quiet>{/if}
        </Section>
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("Contact")}>
          <Facts>
            <Fact label={t("Email")}><a class="block truncate underline-offset-4 hover:underline" title={person.email} href={`mailto:${person.email}`}><bdi>{person.email}</bdi></a></Fact>
            {#if person.phone}<Fact label={t("Phone")}><a class="underline-offset-4 hover:underline" href={`tel:${person.phone}`}><bdi dir="ltr">{person.phone}</bdi></a></Fact>{/if}
            {#if person.timezone}<Fact label={t("Timezone")}><bdi>{person.timezone}</bdi></Fact>{/if}
            <Fact label={t("Last active")}><bdi>{ago(person.lastActive, language())}</bdi></Fact>
          </Facts>
        </Section>
        {#if seesProjects}
          <Section title={t("Projects")}>
            {#if projects.length}
              <ul class="flex flex-col gap-2.5">
                {#each projects as project (project.id)}
                  <li class="flex min-w-0 items-center gap-2.5 text-[13px]">
                    <span aria-hidden="true" class="size-2 shrink-0 rounded-full" style:background={project.color}></span>
                    <InlineLink to={`/projects/${encodeURIComponent(project.id)}`} class="min-w-0 flex-1 truncate text-start">{project.name}</InlineLink>
                    <span class="shrink-0 text-muted-foreground">{project.leadId === person.id ? t("Lead") : t(projectStatusName[project.status])}</span>
                  </li>
                {/each}
              </ul>
            {:else}<Quiet>{t("Not on a project yet.")}</Quiet>{/if}
          </Section>
        {/if}
        {#if person.department}
          <Section title={fill(t("Also in {department}"), { department: dt(person.department) })}>
            {#if colleagues.length}
              <ul class="flex flex-col gap-2.5">
                {#each colleagues as row (row.id)}
                  <li class="flex min-w-0 items-center gap-2.5 text-[13px]">
                    <PersonAvatar person={row} />
                    <span class="flex min-w-0 flex-1 flex-col">
                      <InlineLink to={userPath(row.id)} class="truncate text-start">{row.name}</InlineLink>
                      <span class="truncate text-[12px] text-muted-foreground">{dt(row.title)}</span>
                    </span>
                  </li>
                {/each}
              </ul>
            {:else}<Quiet>{t("No one else in this department yet.")}</Quiet>{/if}
          </Section>
        {/if}
      </div>
    </div>
  </div>
{:else}
  <ErrorPage code="404" />
{/if}
