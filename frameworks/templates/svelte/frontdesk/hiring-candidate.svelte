<script lang="ts">
  import { ArrowRight, Check, Mail } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Candidate, CandidateStage } from "./data"
  import { useDashboardFormat } from "./dashboard-widgets"
  import { ErrorPage } from "./errors"
  import { useCandidateMove } from "./hiring-candidate-move.svelte"
  import { candidatePath, hiringPath, jobPath, sourceName, stageName } from "./hiring-kit"
  import RejectDialog from "./hiring-reject-dialog.svelte"
  import StageBadge from "./hiring-stage-badge.svelte"
  import StageMenu from "./hiring-stage-menu.svelte"
  import { useT } from "./i18n"
  import { icon, InlineLink, PageHeader, pageStack, PersonAvatar } from "./kit"
  import { toaster, useStore } from "./store.svelte"
  import { Fact, Facts, Quiet, Section } from "./team-kit"
  import { fill } from "./team-strings"

  let { id }: { id: string } = $props()
  const store = useStore()
  const t = useT()
  const format = useDashboardFormat()
  const moves = useCandidateMove()
  const path: CandidateStage[] = ["applied", "screening", "interview", "offer", "hired"]

  let candidate = $derived(store.state.candidates.find((row) => row.id === id))
  let notes = $state(untrack(() => candidate?.notes ?? ""))
  let job = $derived(store.state.jobs.find((row) => row.id === candidate?.jobId))
  let step = $derived(candidate ? path.indexOf(candidate.stage) : -1)
  let next = $derived(step >= 0 && step < path.length - 1 ? path[step + 1] : undefined)
  let others = $derived(store.state.candidates.filter((row) => row.jobId === candidate?.jobId && row.id !== id && row.stage !== "rejected").slice(0, 5))
  let notesChanged = $derived(notes.trim() !== candidate?.notes.trim())

  function saveNotes(event: SubmitEvent, person: Candidate) {
    event.preventDefault()
    try {
      store.actions.updateCandidate(person.id, { notes: notes.trim() })
    } catch (cause) {
      toaster.error(cause instanceof Error ? cause.message : t("Could not save these notes."))
    }
  }
</script>

{#if candidate}
  {@const person = candidate}
  <div class={pageStack}>
    {#snippet lead()}<PersonAvatar person={person} size="lg" />{/snippet}
    {#snippet badges()}<StageBadge stage={person.stage} />{/snippet}
    {#snippet description()}{#if job}{fill(t("Applied for {job}"), { job: job.title })} · {/if}<bdi>{person.location}</bdi>{/snippet}
    {#snippet actions()}
      <Button>
        {#snippet render({ props, state, children })}<a {...props} href={`mailto:${person.email}`}>{@render children?.(state)}</a>{/snippet}
        <Mail {...icon} />{t("Email")}
      </Button>
      {#if moves.editable}
        {#if next}
          {@const target = next}
          <Button variant="primary" onclick={() => moves.move(person, target)} data-agent-confirm={target === "hired" ? `Marks ${person.name} as hired` : undefined}>
            {fill(t("Move to {stage}"), { stage: t(stageName(target)) })}<ArrowRight {...icon} class="rtl:-scale-x-100" />
          </Button>
        {/if}
        <StageMenu candidate={person} move={moves.move} />
      {/if}
    {/snippet}
    <PageHeader back={{ to: job ? jobPath(job.id) : `${hiringPath}?view=pipeline`, label: job?.title ?? t("Hiring") }}
      title={person.name} {lead} {badges} {description} {actions} />

    <Section title={t("Progress")} description={person.stage === "rejected" ? t("This application was rejected. Move it to a stage to reopen it.") : undefined}>
      <ol class={["grid grid-cols-5 gap-2", person.stage === "rejected" && "opacity-60"]}>
        {#each path as stage, index (stage)}
          {@const done = step > index}
          {@const current = step === index}
          <li aria-current={current ? "step" : undefined} class="flex min-w-0 flex-col gap-2">
            <span aria-hidden="true" class={["h-1 rounded-full", done || current ? "bg-[var(--chart-1)]" : "bg-border"]}></span>
            <span class={["flex min-w-0 items-center gap-1.5 text-[12px] sm:text-[13px]", current ? "font-semibold" : "text-muted-foreground"]}>
              {#if done}<Check {...icon} class="size-3.5 shrink-0 max-sm:hidden" />{/if}
              <span class="truncate">{t(stageName(stage))}</span>
            </span>
          </li>
        {/each}
      </ol>
    </Section>

    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("Notes")} description={t("Shared with everyone who can see hiring.")}>
          <form class="flex flex-col gap-3" onsubmit={(event) => saveNotes(event, person)}>
            <Textarea aria-label={t("Notes")} rows={5} value={notes} readOnly={!moves.editable} oninput={(event) => { notes = event.currentTarget.value }} dir="auto" />
            {#if moves.editable}
              <div class="flex justify-end gap-2">
                {#if notesChanged}<Button variant="ghost" type="button" onclick={() => { notes = person.notes }}>{t("Discard")}</Button>{/if}
                <Button type="submit" disabled={!notesChanged}>{t("Save notes")}</Button>
              </div>
            {/if}
          </form>
        </Section>
        <Section title={t("Activity")}>
          <ol class="relative flex flex-col gap-4 ps-5 before:absolute before:inset-y-1.5 before:start-[5px] before:w-px before:bg-border">
            {#if person.updatedAt !== person.appliedAt}
              <li class="relative text-[13px]">
                <span aria-hidden="true" class="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-[var(--chart-2)]"></span>
                <p class="font-medium">{fill(t("In {stage}"), { stage: t(stageName(person.stage)) })}</p>
                <p class="text-muted-foreground"><bdi>{format().date(person.updatedAt)}</bdi></p>
              </li>
            {/if}
            <li class="relative text-[13px]">
              <span aria-hidden="true" class="absolute -start-5 top-1.5 size-[11px] rounded-full border-2 border-card bg-muted-foreground"></span>
              <p class="font-medium">{fill(t("Applied through {source}"), { source: t(sourceName[person.source]).toLowerCase() })}</p>
              <p class="text-muted-foreground"><bdi>{format().date(person.appliedAt)}</bdi></p>
            </li>
          </ol>
        </Section>
      </div>
      <div class="flex min-w-0 flex-col gap-[var(--fd-gap)]">
        <Section title={t("Details")}>
          <Facts>
            <Fact label={t("Email")}><a class="underline-offset-4 hover:underline" href={`mailto:${person.email}`}><bdi>{person.email}</bdi></a></Fact>
            <Fact label={t("Location")}><bdi>{person.location}</bdi></Fact>
            <Fact label={t("Source")}>{t(sourceName[person.source])}</Fact>
            <Fact label={t("Job")}>{#if job}<InlineLink to={jobPath(job.id)} class="text-start whitespace-normal">{job.title}</InlineLink>{:else}—{/if}</Fact>
            <Fact label={t("Applied")}><bdi>{format().date(person.appliedAt)}</bdi></Fact>
          </Facts>
        </Section>
        <Section title={t("Also applying")}>
          {#if others.length}
            <ul class="flex flex-col gap-2.5">
              {#each others as row (row.id)}
                <li class="flex min-w-0 items-center gap-2.5">
                  <PersonAvatar person={row} /><InlineLink to={candidatePath(row.id)} class="min-w-0 flex-1 truncate text-start">{row.name}</InlineLink><StageBadge stage={row.stage} />
                </li>
              {/each}
            </ul>
          {:else}<Quiet>{t("No one else is in the running for this job.")}</Quiet>{/if}
        </Section>
      </div>
    </div>
    {#if moves.editable && moves.pending}<RejectDialog candidate={moves.pending} reject={moves.reject} close={moves.clear} />{/if}
  </div>
{:else}<ErrorPage code="404" />{/if}
