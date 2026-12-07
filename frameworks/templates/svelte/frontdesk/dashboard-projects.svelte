<script lang="ts">
  import { CalendarClock, CircleCheckBig, FolderKanban, ListTodo } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Meter, MeterIndicator, MeterTrack } from "$lib/components/keyframery/meter"

  import { TODAY } from "./data"
  import { projectStatusName, projectsData, projectsReport, STATUS } from "./dashboard-projects"
  import StandaloneDashboardHeader from "./dashboard-standalone-header.svelte"
  import {
    change, dashboardGrid, dashboardStack, Metrics, MixChart, NoRecords, Panel, PanelLink, RankedList, RecordLink,
    SeriesChart, useDashboardFormat,
  } from "./dashboard-widgets"
  import { counted, fill } from "./format"
  import { useT } from "./i18n"
  import { pageStack, PeopleStack } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { boardPath, taskPath } from "./tasks-paths"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const getFormat = useDashboardFormat()
  let format = $derived(getFormat())
  let state = $derived(store.state)
  let period = $derived(([7, 30, 90] as const).find((days) => days === Number(router.query.get("period"))) ?? 30)
  let data = $derived(projectsData(state, period))
  let activeProjects = $derived({ label: t("Active projects"), value: data.active, format: format.number, comparison: counted(t, data.onHold, "{count} on hold", "{count} on hold"), icon: FolderKanban })
  let stats = $derived(data.showTasks ? [
    activeProjects,
    { label: t("Open tasks"), value: data.open.length, format: format.number, comparison: counted(t, data.overdue.length, "{count} overdue", "{count} overdue"), downIsGood: true, icon: ListTodo },
    { label: t("Tasks completed"), value: data.completed.length, format: format.number, delta: change(data.completed.length, data.completedBefore.length), comparison: t("vs previous period"), icon: CircleCheckBig },
    { label: t("On-time completion"), value: data.onTimeRate, format: format.percent, delta: change(data.onTimeRate, data.onTimeRateBefore), comparison: t("vs previous period"), icon: CalendarClock },
  ] : [activeProjects])
</script>

{#snippet allTasks()}<PanelLink to="/tasks">{t("All tasks")}</PanelLink>{/snippet}

<div class={pageStack}>
  <StandaloneDashboardHeader title={t("Projects dashboard")} {period} report={() => projectsReport(state, period)} name="projects" />
  <section aria-label={t("Projects dashboard")} class={dashboardStack}>
    <Metrics label={t("Project metrics")} items={stats} />
    <div class={dashboardGrid}>
      <Panel title={data.showTasks ? t("Project progress") : t("Projects")} description={data.showTasks ? t("Share of each project’s tasks that are done") : undefined} class={data.showTasks ? "lg:col-span-2" : "lg:col-span-3"}>
        {#snippet action()}<PanelLink to="/projects">{t("All projects")}</PanelLink>{/snippet}
        <ul class="divide-y divide-border">
          {#each data.projects as { project, tasks, done, progress, lead } (project.id)}
            {@const late = project.status !== "complete" && Date.parse(project.dueAt) < TODAY}
            <li class={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 ${data.showTasks ? "sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_auto]" : ""}`}>
              <div class="flex min-w-0 items-center gap-2.5">
                <span aria-hidden="true" class="size-2 shrink-0 rounded-full" style:background={project.color}></span>
                <div class="min-w-0">
                  <RecordLink to={`/projects/${encodeURIComponent(project.id)}`}>{project.name}</RecordLink>
                  <p class="truncate text-[12px] text-muted-foreground">{#if lead}{lead.name} · {/if}<span class:text-destructive={late}>{fill(t("Due {date}"), { date: format.day(project.dueAt) })}</span></p>
                </div>
              </div>
              {#if data.showTasks}
                <Meter value={done} max={Math.max(1, tasks)} aria-label={fill(t("{name} progress"), { name: project.name })} locale={format.locale} class="col-span-2 row-start-2 flex items-center gap-3 sm:col-span-1 sm:row-start-auto">
                  <MeterTrack class="flex-1" style={`--meter-fill:${project.color}`}><MeterIndicator /></MeterTrack>
                  <span class="w-20 shrink-0 text-end text-[12px] text-muted-foreground tabular-nums">{format.number(done)}/{format.number(tasks)} · {format.percent(progress)}</span>
                </Meter>
              {/if}
              <Badge variant={project.status === "active" ? "success" : project.status === "on-hold" ? "outline" : "secondary"} class="justify-self-end">{t(projectStatusName[project.status])}</Badge>
            </li>
          {/each}
        </ul>
      </Panel>
      {#if data.showTasks}
        <Panel title={t("Tasks by status")} description={t("Every task across the workspace")}>
          <MixChart title={t("Tasks")} items={data.statuses.map(({ label, value }) => ({ label: t(label), value }))} />
        </Panel>
      {/if}
    </div>
    {#if data.showTasks}
      <div class={dashboardGrid}>
        <Panel title={t("Open tasks over time")} description={period === 7 ? t("Open at the end of each day, with tasks created and completed") : t("Open at the end of each week, with tasks created and completed")}
          class={data.showTeam ? "lg:col-span-2" : "lg:col-span-3"} action={data.showTeam ? undefined : allTasks}>
          <SeriesChart
            title={t("Open tasks over time")}
            type="bar"
            data={data.series.map((row) => ({ period: format.day(row.from), open: row.open, created: row.created, completed: row.completed }))}
            config={{ open: { label: t("Open"), color: "var(--chart-1)" }, created: { label: t("Created"), color: "var(--chart-2)" }, completed: { label: t("Completed"), color: "var(--chart-3)" } }}
            formatValue={format.number}
          />
        </Panel>
        {#if data.showTeam}
          <Panel title={t("Workload")} description={t("Open tasks by assignee")} action={allTasks}>
            <RankedList items={data.workload.map(({ member, value }) => ({ label: member.name, value }))} total={data.open.length} />
          </Panel>
        {/if}
      </div>
      <Panel title={t("Upcoming deadlines")} description={t("Open tasks due in the next two weeks, overdue first")}>
        {#if data.upcoming.length}
          <ul class="grid gap-x-8 md:grid-cols-2">
            {#each data.upcoming.slice(0, 10) as task (task.id)}
              {@const project = state.projects.find((row) => row.id === task.projectId)}
              {@const overdue = Date.parse(task.dueAt!) < TODAY}
              {@const people = task.assigneeIds.map((id) => data.team.find((member) => member.id === id)).filter((member) => !!member)}
              <li class="flex min-w-0 items-center gap-3 border-b border-border py-2.5">
                <span class={`w-14 shrink-0 text-[12px] tabular-nums ${overdue ? "font-medium text-destructive" : "text-muted-foreground"}`}><bdi>{format.day(task.dueAt!)}</bdi></span>
                <div class="min-w-0 flex-1">
                  <RecordLink to={taskPath(task, boardPath(task.boardId))}>{task.title}</RecordLink>
                  <p class="truncate text-[12px] text-muted-foreground">{project?.name ?? t("No project")} · {t(STATUS.find((status) => status.id === task.status)!.label)}</p>
                </div>
                {#if people.length}<PeopleStack {people} />{/if}
              </li>
            {/each}
          </ul>
        {:else}
          <NoRecords>{t("Nothing due in the next two weeks.")}</NoRecords>
        {/if}
      </Panel>
    {/if}
  </section>
</div>
