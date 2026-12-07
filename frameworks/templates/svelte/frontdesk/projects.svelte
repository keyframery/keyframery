<script lang="ts">
  import { FolderKanban, LayoutGrid, List, Plus, Search } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "$lib/components/keyframery/empty"
  import { Input, InputGroup } from "$lib/components/keyframery/input"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { Member, Project, Task } from "./data"
  import { useLanguage, useT } from "./i18n"
  import { Choice, icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import CreateProjectDialog from "./projects-create.svelte"
  import { projectDate, projectPath, projectStatuses } from "./projects-kit"
  import ProjectProgress from "./projects-progress.svelte"
  import ProjectStatus from "./projects-status.svelte"
  import { useProjectsT } from "./projects-strings"
  import { useRouter } from "./router.svelte"
  import { can, useStore } from "./store.svelte"

  type ProjectRow = { project: Project; lead: Member | undefined; tasks: Task[] }

  const t = useProjectsT()
  const ui = useT()
  const language = useLanguage()
  const router = useRouter()
  const store = useStore()
  let writable = $derived(can(store.state, "projects:write"))
  let showTasks = $derived(can(store.state, "tasks:read"))
  let grid = $derived(router.query.get("view") === "grid")
  let creating = $derived(writable && router.query.get("new") === "1")
  let search = $state("")
  let status = $state("all")
  let term = $derived(search.trim().toLocaleLowerCase())
  let rows: ProjectRow[] = $derived(store.state.projects
    .filter((project) => (status === "all" || project.status === status) && [project.name, project.description].some((text) => text.toLocaleLowerCase().includes(term)))
    .map((project) => ({
      project,
      lead: store.state.team.find(({ id }) => id === project.leadId),
      tasks: showTasks ? store.state.tasks.filter(({ projectId }) => projectId === project.id) : [],
    })))
</script>

{#snippet date(value: string)}<time datetime={value}>{projectDate(value, language())}</time>{/snippet}

{#snippet projectTile({ project, lead, tasks }: ProjectRow)}
  <Card class="h-full gap-4">
    <CardHeader class="gap-2">
      <div class="flex items-center justify-between gap-3">
        <div class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[color-mix(in_oklab,var(--project-color)_14%,transparent)] text-[color:color-mix(in_oklab,var(--project-color)_72%,var(--foreground))]" style:--project-color={project.color}>
          <FolderKanban {...icon} />
        </div>
        <ProjectStatus status={project.status} />
      </div>
      <CardTitle>
        {#snippet render({ props, children, state })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}
        <InlineLink to={projectPath(project.id)} class="block whitespace-normal text-[15px] wrap-anywhere"><bdi>{project.name}</bdi></InlineLink>
      </CardTitle>
      {#if project.description}<p dir="auto" class="min-h-10 text-[13px] leading-5 text-muted-foreground wrap-anywhere">{project.description}</p>{/if}
    </CardHeader>
    <CardContent class="mt-auto space-y-4">
      {#if showTasks}<ProjectProgress {tasks} />{/if}
      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
        <span class="flex min-w-0 items-center gap-2" title={t("Project lead")}>
          <PersonAvatar person={lead} />
          <bdi class="truncate">{lead?.name ?? "—"}</bdi>
        </span>
        <span class="text-xs text-muted-foreground">{t("Due")} {@render date(project.dueAt)}</span>
      </div>
    </CardContent>
  </Card>
{/snippet}

<div class={pageStack}>
  <PageHeader title={ui("Projects")} description={t("Track clinic rollouts and product work across the team.")}>
    {#snippet actions()}
      {#if writable}
        <Button variant="primary" onclick={() => router.setQuery({ new: "1" }, { replace: true })}><Plus {...icon} />{t("New project")}</Button>
      {/if}
    {/snippet}
  </PageHeader>
  <div class="flex flex-wrap items-center gap-2">
    <InputGroup class="w-full sm:w-60">
      <Search {...icon} />
      <Input aria-label={t("Search projects")} placeholder={t("Search projects")} value={search} oninput={(event) => { search = event.currentTarget.value }} />
    </InputGroup>
    <Choice label={t("Project status")} value={status} onChange={(value) => { status = value }} class="w-36"
      options={[{ value: "all", label: t("All statuses") }, ...Object.entries(projectStatuses).map(([value, label]) => ({ value, label: t(label) }))]}
    />
    <SegmentedControl
      value={grid ? "grid" : "list"} aria-label={t("Project view")} class="ms-auto [--segmented-control-height:1.75rem]"
      onValueChange={(value) => { if (value) router.setQuery({ view: value === "grid" ? "grid" : null }) }}
    >
      <SegmentedControlItem value="list"><List {...icon} />{t("List")}</SegmentedControlItem>
      <SegmentedControlItem value="grid"><LayoutGrid {...icon} />{t("Grid")}</SegmentedControlItem>
    </SegmentedControl>
  </div>
  {#if !rows.length}
    <Empty class="min-h-52 rounded-[14px] border border-dashed border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon"><FolderKanban {...icon} /></EmptyMedia>
        <EmptyTitle>{t(store.state.projects.length ? "No matching projects" : "No projects yet")}</EmptyTitle>
      </EmptyHeader>
      {#if term || status !== "all"}
        <Button onclick={() => { search = ""; status = "all" }}>{t("Clear filters")}</Button>
      {/if}
    </Empty>
  {:else if grid}
    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {#each rows as row (row.project.id)}{@render projectTile(row)}{/each}
    </div>
  {:else}
    <Card class="min-w-0 py-0">
      <Table aria-label={ui("Projects")} class="w-full table-fixed [--table-height:var(--fd-row-tall,3.5rem)] [--table-padding:1rem]">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{ui("Project")}</TableHead>
            <TableHead class="w-27 text-start sm:w-30">{ui("Status")}</TableHead>
            <TableHead class="hidden w-34 text-start md:table-cell lg:w-40">{t("Project lead")}</TableHead>
            {#if showTasks}<TableHead class="hidden w-34 text-start lg:table-cell xl:w-42">{t("Task progress")}</TableHead>{/if}
            <TableHead class="hidden w-30 text-start sm:table-cell lg:w-33">{ui("Due date")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {#each rows as { project, lead, tasks } (project.id)}
            <TableRow>
              <TableCell class="py-2">
                <InlineLink to={projectPath(project.id)} class="block max-w-full whitespace-normal text-start wrap-anywhere"><bdi>{project.name}</bdi></InlineLink>
                <span class="block text-xs text-muted-foreground sm:hidden">{@render date(project.dueAt)}</span>
                {#if project.description}<span class="hidden truncate text-xs text-muted-foreground sm:block" dir="auto">{project.description}</span>{/if}
              </TableCell>
              <TableCell><ProjectStatus status={project.status} /></TableCell>
              <TableCell class="hidden md:table-cell">
                <span class="flex min-w-0 items-center gap-2">
                  <PersonAvatar person={lead} />
                  <bdi class="truncate">{lead?.name ?? "—"}</bdi>
                </span>
              </TableCell>
              {#if showTasks}<TableCell class="hidden lg:table-cell"><ProjectProgress {tasks} /></TableCell>{/if}
              <TableCell class="hidden text-muted-foreground sm:table-cell">{@render date(project.dueAt)}</TableCell>
            </TableRow>
          {/each}
        </TableBody>
      </Table>
    </Card>
  {/if}
  {#if creating}<CreateProjectDialog onClose={() => router.setQuery({ new: null }, { replace: true })} />{/if}
</div>
