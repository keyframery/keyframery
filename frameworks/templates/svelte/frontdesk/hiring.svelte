<script lang="ts">
  import { BriefcaseBusiness, CalendarClock, Handshake, Plus, UsersRound } from "@lucide/svelte"
  import { Roll, Stat, StatComparison, StatGroup, StatIcon, StatLabel, StatValue } from "$lib/components/keyframery/stat"
  import { Tabs, TabsList, TabsPanel, TabsTab } from "$lib/components/keyframery/tabs"

  import { useDashboardFormat } from "./dashboard-widgets"
  import { useCandidateMove } from "./hiring-candidate-move.svelte"
  import JobsTable from "./hiring-jobs-table.svelte"
  import { hiringPath } from "./hiring-kit"
  import CandidatePipeline from "./hiring-pipeline.svelte"
  import RejectDialog from "./hiring-reject-dialog.svelte"
  import { useT } from "./i18n"
  import { Choice, icon, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"
  import { counted } from "./team-strings"

  const store = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const moves = useCandidateMove()
  let pipeline = $derived(router.query.get("view") === "pipeline")
  let job = $derived(store.state.jobs.find((row) => row.id === router.query.get("job")))
  let candidates = $derived(job ? store.state.candidates.filter((candidate) => candidate.jobId === job?.id) : store.state.candidates)
  let stats = $derived([
    { label: t("Open jobs"), Icon: BriefcaseBusiness, value: store.state.jobs.filter((job) => job.status === "open").length,
      detail: counted(t, store.state.jobs.filter((job) => job.status === "draft").length, "{count} draft waiting", "{count} drafts waiting") },
    { label: t("Active candidates"), Icon: UsersRound, value: store.state.candidates.filter((candidate) => candidate.stage !== "hired" && candidate.stage !== "rejected").length,
      detail: counted(t, store.state.candidates.length, "{count} application in total", "{count} applications in total") },
    { label: t("In interviews"), Icon: CalendarClock, value: store.state.candidates.filter((candidate) => candidate.stage === "interview").length, detail: t("Across every open job") },
    { label: t("Offers out"), Icon: Handshake, value: store.state.candidates.filter((candidate) => candidate.stage === "offer").length,
      detail: counted(t, store.state.candidates.filter((candidate) => candidate.stage === "hired").length, "{count} hire so far", "{count} hires so far") },
  ])
</script>

<div class={pageStack}>
  {#snippet actions()}
    <LinkButton variant="primary" link={linkProps(router, `${hiringPath}/new`)}><Plus {...icon} />{t("Create job")}</LinkButton>
  {/snippet}
  <PageHeader title={t("Hiring")} description={t("Open roles at Larkspur and the people applying for them.")}
    actions={moves.editable ? actions : undefined} />
  <StatGroup aria-label={t("Hiring in figures")} gridClassName="grid-cols-2 lg:grid-cols-4">
    {#each stats as { label, Icon, value, detail } (label)}
      <Stat {label} {value} formatValue={format().number} class="[--stat-padding:0.875rem] sm:[--stat-padding:1.25rem]">
        <StatLabel />
        <StatIcon class="hidden sm:grid"><Icon aria-hidden="true" /></StatIcon>
        <StatValue class="text-[24px] sm:text-[28px]">{#snippet children(point)}<bdi dir="ltr"><Roll text={point.text} /></bdi>{/snippet}</StatValue>
        <StatComparison class="whitespace-normal">{detail}</StatComparison>
      </Stat>
    {/each}
  </StatGroup>
  <Tabs value={pipeline ? "pipeline" : "jobs"}
    onValueChange={(next) => router.setQuery({ view: next === "pipeline" ? "pipeline" : null }, { replace: false })}
    class="gap-[var(--fd-gap)]">
    <TabsList aria-label={t("Hiring views")}>
      {#each [{ value: "jobs", to: hiringPath, label: t("Jobs") }, { value: "pipeline", to: `${hiringPath}?view=pipeline`, label: t("Pipeline") }] as tab (tab.value)}
        {@const link = linkProps(router, tab.to)}
        <TabsTab value={tab.value} onclick={link.onclick}>
          {#snippet render({ props, state, children })}<a {...props} href={link.href}>{@render children?.(state)}</a>{/snippet}
          {tab.label}
        </TabsTab>
      {/each}
    </TabsList>
    <TabsPanel value="jobs">{#if !pipeline}<JobsTable editable={moves.editable} />{/if}</TabsPanel>
    <TabsPanel value="pipeline">
      {#if pipeline}
        <div class="flex min-w-0 flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <Choice label={t("Job")} class="w-auto min-w-56 max-sm:w-full" value={job?.id ?? "all"}
              onChange={(value) => router.setQuery({ job: value === "all" ? null : value })}
              options={[{ value: "all", label: t("All jobs") }, ...store.state.jobs.map((row) => ({ value: row.id, label: row.title }))]} />
            <span class="text-[13px] text-muted-foreground">{counted(t, candidates.length, "{count} candidate", "{count} candidates")}</span>
          </div>
          <CandidatePipeline {candidates} jobs={store.state.jobs} editable={moves.editable} move={moves.move} showJob={!job} />
        </div>
      {/if}
    </TabsPanel>
  </Tabs>
  {#if moves.editable && moves.pending}<RejectDialog candidate={moves.pending} reject={moves.reject} close={moves.clear} />{/if}
</div>
