<script lang="ts">
  import { Archive, Ellipsis, Pencil, Plus, RotateCcw, Trash2 } from "@lucide/svelte"
  import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "$lib/components/keyframery/alert-dialog"
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { Meter, MeterIndicator, MeterLabel, MeterTrack } from "$lib/components/keyframery/meter"

  import { candidateStages, type Job } from "./data"
  import { useDashboardFormat } from "./dashboard-widgets"
  import { ErrorPage } from "./errors"
  import AddCandidateDialog from "./hiring-add-candidate.svelte"
  import { useCandidateMove } from "./hiring-candidate-move.svelte"
  import JobStatus from "./hiring-job-status.svelte"
  import { hiringPath, jobPath, jobTypeName, stageColor, stageName } from "./hiring-kit"
  import CandidatePipeline from "./hiring-pipeline.svelte"
  import RejectDialog from "./hiring-reject-dialog.svelte"
  import { translate, useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"
  import { Fact, Facts, Section } from "./team-kit"
  import { counted, fill } from "./team-strings"

  let { id }: { id: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  const format = useDashboardFormat()
  const moves = useCandidateMove()
  let adding = $state(false)
  let closing = $state(false)
  let deleting = $state(false)
  let removed = $state.raw<Job>()
  let job = $derived(store.state.jobs.find((row) => row.id === id) ?? removed)
  let candidates = $derived(store.state.candidates.filter((candidate) => candidate.jobId === id))
  let manager = $derived(store.state.team.find((member) => member.id === job?.hiringManagerId))
  let inPipeline = $derived(candidates.filter((candidate) => candidate.stage !== "rejected"))

  function setStatus(status: Job["status"]) {
    try {
      store.actions.updateJob(id, { status })
      closing = false
    } catch (source) {
      toaster.error(source instanceof Error ? source.message : t("Could not save this job."))
    }
  }

  function deleteJob() {
    if (!job) return
    const target = job
    try {
      store.actions.deleteJob(id)
      removed = target
      deleting = false
    } catch (source) {
      toaster.error(source instanceof Error ? source.message : t("Could not delete this job."))
    }
  }
</script>

{#if job}
  {@const current = job}
  <div class={pageStack}>
    {#snippet badges()}<JobStatus status={current.status} />{/snippet}
    {#snippet description()}{translate(t.language, current.department)} · <bdi>{translate(t.language, current.location)}</bdi> · {t(jobTypeName[current.type])}{/snippet}
    {#snippet actions()}
      <LinkButton link={linkProps(router, `${jobPath(id)}/edit`)}><Pencil {...icon} />{t("Edit")}</LinkButton>
      {#if current.status === "open"}
        <Button onclick={() => { closing = true }}><Archive {...icon} />{t("Close job")}</Button>
      {:else}
        <Button data-agent-confirm={`${current.status === "draft" ? "Publishes" : "Reopens"} the ${current.title} job to applications`} onclick={() => setStatus("open")}>
          <RotateCcw {...icon} />{current.status === "draft" ? t("Publish job") : t("Reopen job")}
        </Button>
      {/if}
      <Button variant="primary" onclick={() => { adding = true }}><Plus {...icon} />{t("Add candidate")}</Button>
      <Menu>
        <MenuTrigger aria-label={t("More job actions")}>
          {#snippet render({ props })}<Button {...props} size="icon" variant="ghost"><Ellipsis {...icon} /></Button>{/snippet}
        </MenuTrigger>
        <MenuContent align="end">
          <MenuItem value="delete" destructive disabled={candidates.length > 0} onclick={() => { deleting = true }}>
            <Trash2 {...icon} />{candidates.length ? t("Delete (close it to keep its candidates)") : t("Delete job")}
          </MenuItem>
        </MenuContent>
      </Menu>
    {/snippet}
    <PageHeader back={{ to: hiringPath, label: t("Hiring") }} title={current.title} {badges} {description} actions={moves.editable ? actions : undefined} />

    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("About the role")}>
          <p class="max-w-[68ch] text-[14px] leading-relaxed whitespace-pre-line text-pretty" dir="auto">{current.description}</p>
        </Section>
        <Section title={t("Pipeline")} description={counted(t, inPipeline.length, "{count} candidate in the running", "{count} candidates in the running")}>
          <ul class="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-5">
            {#each candidateStages.filter((stage) => stage.id !== "rejected") as stage (stage.id)}
              {@const n = candidates.filter((candidate) => candidate.stage === stage.id).length}
              <li>
                <Meter value={n} max={Math.max(1, candidates.length)} aria-label={t(stageName(stage.id))} locale={format().locale} getValueLabel={() => format().number(n)} class="flex flex-col gap-2">
                  <MeterLabel class="text-[12px] text-muted-foreground">{t(stageName(stage.id))}</MeterLabel>
                  <span class="text-[20px] leading-none font-semibold tabular-nums">{format().number(n)}</span>
                  <MeterTrack style={`--meter-fill:${stageColor[stage.id]}`}><MeterIndicator /></MeterTrack>
                </Meter>
              </li>
            {/each}
          </ul>
        </Section>
      </div>
      <Section title={t("Details")}>
        <Facts>
          <Fact label={t("Status")}><JobStatus status={current.status} /></Fact>
          <Fact label={t("Hiring manager")}>
            {#if manager}<span class="flex min-w-0 items-center gap-2"><PersonAvatar person={manager} /><InlineLink to={`/profiles/user/${encodeURIComponent(manager.id)}`}>{manager.name}</InlineLink></span>
            {:else}{t("Unassigned")}{/if}
          </Fact>
          <Fact label={t("Department")}>{translate(t.language, current.department)}</Fact>
          <Fact label={t("Employment type")}>{t(jobTypeName[current.type])}</Fact>
          <Fact label={t("Location")}><bdi>{translate(t.language, current.location)}</bdi></Fact>
          <Fact label={t("Posted")}><bdi>{format().date(current.createdAt)}</bdi></Fact>
          <Fact label={t("Updated")}><bdi>{format().date(current.updatedAt)}</bdi></Fact>
        </Facts>
      </Section>
    </div>

    <section aria-labelledby="job-candidates" class="flex min-w-0 flex-col gap-3">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="job-candidates" class="text-[15px] font-semibold tracking-tight">{t("Candidates")}</h2>
        <span class="text-[13px] text-muted-foreground">{counted(t, candidates.length, "{count} application", "{count} applications")}</span>
      </div>
      <CandidatePipeline {candidates} jobs={store.state.jobs} editable={moves.editable} move={moves.move} showJob={false} />
    </section>

    {#if moves.editable && moves.pending}<RejectDialog candidate={moves.pending} reject={moves.reject} close={moves.clear} />{/if}
    {#if adding}<AddCandidateDialog job={current} close={() => { adding = false }} />{/if}
    <AlertDialog bind:open={closing}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{fill(t("Close {job}?"), { job: current.title })}</AlertDialogTitle>
          <AlertDialogDescription>{t("The job stops taking applications. Its candidates stay in the pipeline, and you can reopen it at any time.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={`Closes the ${current.title} job to new applications`} onclick={() => setStatus("closed")}>
            {t("Close job")}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog bind:open={deleting} onOpenChangeComplete={(open) => { if (!open && removed) router.navigate(hiringPath) }}>
      <AlertDialogBackdrop />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{fill(t("Delete {job}?"), { job: current.title })}</AlertDialogTitle>
          <AlertDialogDescription>{t("This removes the job from Larkspur. It can’t be undone.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose>{t("Cancel")}</AlertDialogClose>
          <Button variant="destructive" data-agent-confirm={`Deletes the ${current.title} job`} onclick={deleteJob}>{t("Delete job")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
{:else}<ErrorPage code="404" />{/if}
