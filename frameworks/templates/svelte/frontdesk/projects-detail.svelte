<script lang="ts">
  import { CalendarDays, CheckCircle2, File, ListChecks, MessageSquare, Plus } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Card, CardAction, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "$lib/components/keyframery/tabs"

  import type { Project } from "./data"
  import { ErrorPage } from "./errors"
  import { count, localeForLanguage } from "./format"
  import { useLanguage, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PeopleStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { projectDate, projectPath } from "./projects-kit"
  import ProjectProgress from "./projects-progress.svelte"
  import ProjectStatus from "./projects-status.svelte"
  import { useProjectsT } from "./projects-strings"
  import { linkProps, useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  const sections = [
    { id: "overview", title: "Overview" },
    { id: "tasks", title: "Tasks", permission: "tasks:read" },
    { id: "files", title: "Files", permission: "files:read" },
    { id: "team", title: "Team", permission: "team:read" },
    { id: "activity", title: "Activity" },
  ] as const
  const taskStatuses = { backlog: "Backlog", todo: "To do", "in-progress": "In progress", review: "In review", done: "Done" } as const

  let { id }: { id: string } = $props()
  const t = useProjectsT()
  const ui = useT()
  const language = useLanguage()
  const router = useRouter()
  const store = useStore()
  let project = $derived(store.state.projects.find((item) => item.id === id))
  let views = $derived(sections.filter((section) => !("permission" in section) || can(store.state, section.permission)))
  let view = $derived(views.find(({ id }) => id === router.query.get("tab"))?.id ?? "overview")
  let showTasks = $derived(can(store.state, "tasks:read"))
  let tasks = $derived(showTasks ? store.state.tasks.filter(({ projectId }) => projectId === id) : [])
  let files = $derived(can(store.state, "files:read") ? store.state.files.filter(({ projectId }) => projectId === id) : [])
  let board = $derived(store.state.boards.find(({ projectId }) => projectId === id))
  let folder = $derived(store.state.folders.find(({ projectId, parentId }) => projectId === id && !parentId))
  let boardPath = $derived(board && `/tasks/boards/${encodeURIComponent(board.id)}`)
  let folderPath = $derived(folder && `/files/folders/${encodeURIComponent(folder.id)}`)
  let upNext = $derived(tasks.filter(({ status }) => status !== "done").sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999")).slice(0, 4))
  let size = $derived(new Intl.NumberFormat(localeForLanguage(language()), { style: "unit", unit: "kilobyte", maximumFractionDigits: 1 }))
  const destination = (tab: string) => projectPath(id) + (tab === "overview" ? "" : `?tab=${tab}`)
  const member = (id: string | undefined) => store.state.team.find((person) => person.id === id)

  function projectActivity(row: Project) {
    return [
      { id: row.id, at: row.createdAt, label: t("Project created"), text: row.name, glyph: Plus },
      ...tasks.flatMap((task) => [
        { id: task.id, at: task.createdAt, label: t("Task created"), text: task.title, glyph: ListChecks },
        ...(task.completedAt ? [{ id: `${task.id}-done`, at: task.completedAt, label: t("Task completed"), text: task.title, glyph: CheckCircle2 }] : []),
        ...task.comments.map((comment) => ({ id: comment.id, at: comment.at, label: t("Comment added"), text: task.title, glyph: MessageSquare })),
      ]),
      ...files.map((file) => ({ id: file.id, at: file.createdAt, label: t("File uploaded"), text: file.name, glyph: File })),
    ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
  }
</script>

{#snippet date(value: string)}<time datetime={value}>{projectDate(value, language())}</time>{/snippet}

{#snippet cardTitle(text: string)}
  <CardTitle>
    {#snippet render({ props, children, state })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
    {text}
  </CardTitle>
{/snippet}

{#snippet activityList(entries: ReturnType<typeof projectActivity>)}
  <ol class="divide-y divide-border">
    {#each entries as { id, at, label, text, glyph: Glyph } (id)}
      <li class="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
        <span class="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Glyph {...icon} /></span>
        <div class="min-w-0 flex-1 space-y-0.5">
          <div class="font-medium">{label}</div>
          <div class="text-muted-foreground wrap-anywhere"><bdi>{text}</bdi></div>
        </div>
        <span class="shrink-0 text-xs text-muted-foreground">{@render date(at)}</span>
      </li>
    {/each}
  </ol>
{/snippet}

{#if !project}
  <ErrorPage code="404" />
{:else}
  {@const row = project}
  <div class={pageStack}>
    <PageHeader back={{ to: "/projects", label: ui("Projects") }}>
      {#snippet title()}<bdi class="wrap-anywhere">{row.name}</bdi>{/snippet}
      {#snippet badges()}<ProjectStatus status={row.status} />{/snippet}
      {#snippet actions()}<p class="flex items-center gap-2 text-[13px] text-muted-foreground"><CalendarDays {...icon} />{t("Due")} {@render date(row.dueAt)}</p>{/snippet}
    </PageHeader>
    <Tabs value={view} onValueChange={(value) => { if (value && value !== view) router.navigate(destination(value)) }} class="min-w-0 gap-[var(--fd-section)]">
      <TabsList aria-label={t("Project sections")} class="max-w-full overflow-x-auto">
        {#each views as { id: tab, title } (tab)}
          {@const link = linkProps(router, destination(tab))}
          <TabsTab value={tab} onclick={link.onclick}>
            {#snippet render({ props, children, state })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
            {ui(title)}
          </TabsTab>
        {/each}
      </TabsList>
      <TabsPanel value={view} class="min-w-0">
        {#if view === "overview"}
          {@const lead = member(row.leadId)}
          <div class={`grid gap-4 ${showTasks ? "lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" : ""}`}>
            <Card class="gap-4">
              <CardHeader>{@render cardTitle(t("Project details"))}</CardHeader>
              <CardContent>
                {#if row.description}<p class="mb-5 leading-relaxed wrap-anywhere" dir="auto">{row.description}</p>{/if}
                <dl class="grid grid-cols-2 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                  <div class="min-w-0 space-y-1">
                    <dt class="text-xs text-muted-foreground">{t("Project lead")}</dt>
                    <dd class="flex items-center gap-2"><PersonAvatar person={lead} /><bdi class="truncate">{lead?.name ?? "—"}</bdi></dd>
                  </div>
                  <div class="space-y-1">
                    <dt class="text-xs text-muted-foreground">{t("Start date")}</dt>
                    <dd>{@render date(row.startAt)}</dd>
                  </div>
                  <div class="space-y-1">
                    <dt class="text-xs text-muted-foreground">{ui("Due date")}</dt>
                    <dd>{@render date(row.dueAt)}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
            {#if showTasks}
              <Card class="gap-4">
                <CardHeader>{@render cardTitle(t("Task progress"))}</CardHeader>
                <CardContent class="space-y-4">
                  <ProjectProgress {tasks} />
                  <dl class="grid grid-cols-2 gap-4 border-t border-border pt-4">
                    <div class="space-y-1">
                      <dt class="text-xs text-muted-foreground">{t("Done")}</dt>
                      <dd class="text-xl font-semibold tabular-nums">{count(tasks.filter(({ status }) => status === "done").length, language())}</dd>
                    </div>
                    <div class="space-y-1">
                      <dt class="text-xs text-muted-foreground">{ui("Total")}</dt>
                      <dd class="text-xl font-semibold tabular-nums">{count(tasks.length, language())}</dd>
                    </div>
                  </dl>
                </CardContent>
              </Card>
              <Card class="min-w-0 gap-3">
                <CardHeader>{@render cardTitle(t("Up next"))}</CardHeader>
                <CardContent>
                  {#if upNext.length}
                    <ul class="divide-y divide-border">
                      {#each upNext as task (task.id)}
                        <li class="flex min-w-0 items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                          <div class="min-w-0 flex-1">
                            <InlineLink to={`/tasks/${encodeURIComponent(task.id)}`} class="block max-w-full truncate text-start"><bdi>{task.title}</bdi></InlineLink>
                            <span class="block text-xs text-muted-foreground">{t(taskStatuses[task.status])}</span>
                          </div>
                          <PeopleStack people={task.assigneeIds.map(member)} limit={2} />
                          <span class="w-20 shrink-0 text-end text-xs text-muted-foreground">{#if task.dueAt}{@render date(task.dueAt)}{:else}{t("No due date")}{/if}</span>
                        </li>
                      {/each}
                    </ul>
                  {:else}
                    <p class="text-muted-foreground">{t("All tasks are complete")}</p>
                  {/if}
                </CardContent>
              </Card>
            {/if}
            <Card class="min-w-0 gap-3">
              <CardHeader>
                {@render cardTitle(t("Recent activity"))}
                <CardAction><LinkButton size="sm" variant="ghost" link={linkProps(router, destination("activity"))}>{t("View all")}</LinkButton></CardAction>
              </CardHeader>
              <CardContent>{@render activityList(projectActivity(row).slice(0, 4))}</CardContent>
            </Card>
          </div>
        {:else if view === "tasks"}
          <Card class="min-w-0 gap-3">
            <CardHeader>
              {@render cardTitle(ui("Tasks"))}
              {#if boardPath && router.canOpen(boardPath)}
                <CardAction><LinkButton size="sm" link={linkProps(router, boardPath)}><ListChecks {...icon} />{t("View board")}</LinkButton></CardAction>
              {/if}
            </CardHeader>
            <CardContent>
              {#if tasks.length}
                <Table aria-label={ui("Tasks")} class="w-full table-fixed [--table-padding:0.375rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead class="text-start">{t("Name")}</TableHead>
                      <TableHead class="w-24 text-start sm:w-28">{ui("Status")}</TableHead>
                      <TableHead class="hidden w-32 text-start md:table-cell">{t("Assignees")}</TableHead>
                      <TableHead class="hidden w-32 text-start sm:table-cell">{ui("Due date")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {#each tasks as task (task.id)}
                      <TableRow>
                        <TableCell class="py-2">
                          <InlineLink to={`/tasks/${encodeURIComponent(task.id)}`} class="block whitespace-normal text-start wrap-anywhere"><bdi>{task.title}</bdi></InlineLink>
                          <span class="block text-xs text-muted-foreground sm:hidden">{#if task.dueAt}{@render date(task.dueAt)}{:else}{t("No due date")}{/if}</span>
                        </TableCell>
                        <TableCell><Badge variant={task.status === "done" ? "success" : "secondary"}>{t(taskStatuses[task.status])}</Badge></TableCell>
                        <TableCell class="hidden md:table-cell"><PeopleStack people={task.assigneeIds.map(member)} /></TableCell>
                        <TableCell class="hidden text-muted-foreground sm:table-cell">{#if task.dueAt}{@render date(task.dueAt)}{:else}{t("No due date")}{/if}</TableCell>
                      </TableRow>
                    {/each}
                  </TableBody>
                </Table>
              {:else}
                <p class="text-muted-foreground">{t("No tasks in this project")}</p>
              {/if}
            </CardContent>
          </Card>
        {:else if view === "files"}
          <Card class="min-w-0 gap-3">
            <CardHeader>
              {@render cardTitle(ui("Files"))}
              {#if folderPath && router.canOpen(folderPath)}
                <CardAction><LinkButton size="sm" class="max-sm:px-2" link={linkProps(router, folderPath)}>{t("Open project folder")}</LinkButton></CardAction>
              {/if}
            </CardHeader>
            <CardContent>
              {#if files.length}
                <Table aria-label={ui("Files")} class="w-full table-fixed [--table-padding:0.375rem]">
                  <TableHeader>
                    <TableRow>
                      <TableHead class="text-start">{t("Name")}</TableHead>
                      <TableHead class="w-20 text-start sm:w-32">{t("Size")}</TableHead>
                      <TableHead class="hidden w-32 text-start sm:table-cell">{t("Updated")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {#each files as file (file.id)}
                      <TableRow>
                        <TableCell class="py-2">
                          <InlineLink to={`/files/${encodeURIComponent(file.id)}`} class="block whitespace-normal text-start wrap-anywhere"><bdi>{file.name}</bdi></InlineLink>
                          <span class="block text-xs text-muted-foreground sm:hidden">{@render date(file.updatedAt)}</span>
                        </TableCell>
                        <TableCell class="text-muted-foreground"><bdi>{size.format(file.size / 1000)}</bdi></TableCell>
                        <TableCell class="hidden text-muted-foreground sm:table-cell">{@render date(file.updatedAt)}</TableCell>
                      </TableRow>
                    {/each}
                  </TableBody>
                </Table>
              {:else}
                <p class="text-muted-foreground">{t("No files in this project")}</p>
              {/if}
            </CardContent>
          </Card>
        {:else if view === "team"}
          {@const members = store.state.team.filter(({ id }) => row.memberIds.includes(id))}
          <Card class="gap-3">
            <CardHeader>{@render cardTitle(ui("Team"))}</CardHeader>
            <CardContent>
              {#if members.length}
                <ul class="divide-y divide-border">
                  {#each members as person (person.id)}
                    <li class="flex items-center gap-3 py-2.5">
                      <PersonAvatar {person} size="md" />
                      <div class="min-w-0 flex-1">
                        <bdi class="block truncate font-medium">{person.name}</bdi>
                        <bdi class="block truncate text-xs text-muted-foreground">{person.title}</bdi>
                      </div>
                      {#if person.id === row.leadId}<Badge variant="outline">{t("Project lead")}</Badge>{/if}
                    </li>
                  {/each}
                </ul>
              {:else}
                <p class="text-muted-foreground">{t("No team members in this project")}</p>
              {/if}
            </CardContent>
          </Card>
        {:else if view === "activity"}
          <Card class="gap-3">
            <CardHeader>{@render cardTitle(ui("Activity"))}</CardHeader>
            <CardContent>{@render activityList(projectActivity(row))}</CardContent>
          </Card>
        {/if}
      </TabsPanel>
    </Tabs>
  </div>
{/if}
