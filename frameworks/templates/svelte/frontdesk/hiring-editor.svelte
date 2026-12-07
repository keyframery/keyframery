<script lang="ts">
  import { untrack } from "svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import type { Job } from "./data"
  import { ErrorPage } from "./errors"
  import JobStatus from "./hiring-job-status.svelte"
  import { departments, hiringPath, jobPath, jobStatusName, jobTypeName, stamp } from "./hiring-kit"
  import { translate, useT } from "./i18n"
  import { Choice, LabelledField, PageHeader, pageStack } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { me, useStore } from "./store.svelte"

  type JobDraft = Pick<Job, "title" | "department" | "location" | "type" | "status" | "description" | "hiringManagerId">
  type JobErrors = Partial<Record<keyof JobDraft | "save", string>>

  let { id }: { id?: string } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()

  let job = $derived(id ? store.state.jobs.find((row) => row.id === id) : undefined)
  let draft = $state<JobDraft>(untrack(() => job
    ? { title: job.title, department: job.department, location: job.location, type: job.type, status: job.status, description: job.description, hiringManagerId: job.hiringManagerId }
    : { title: "", department: "Engineering", location: "Remote · US", type: "Full-time", status: "draft", description: "", hiringManagerId: me(store.state)?.id ?? "" }))
  let errors = $state<JobErrors>({})
  let managers = $derived(store.state.team.filter((member) => member.status === "active"))
  let back = $derived(job ? jobPath(job.id) : hiringPath)

  function set<K extends keyof JobDraft>(key: K, value: JobDraft[K]) {
    draft[key] = value
    delete errors[key]
    delete errors.save
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const next: JobErrors = {}
    if (!draft.title.trim()) next.title = t("Enter a job title.")
    if (!draft.location.trim()) next.location = t("Enter where the role is based.")
    if (draft.description.trim().length < 40) next.description = t("Describe the role in at least 40 characters.")
    if (!managers.some((member) => member.id === draft.hiringManagerId)) next.hiringManagerId = t("Choose a hiring manager.")
    if (Object.keys(next).length) {
      errors = next
      const form = event.currentTarget as HTMLFormElement
      requestAnimationFrame(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus())
      return
    }
    const values = { ...draft, title: draft.title.trim(), location: draft.location.trim(), description: draft.description.trim() }
    try {
      const at = stamp()
      if (job) {
        store.actions.updateJob(job.id, { ...values, updatedAt: at })
        router.navigate(jobPath(job.id))
      } else {
        const created = store.actions.createJob({ ...values, createdAt: at, updatedAt: at })
        router.navigate(jobPath(created.id))
      }
    } catch (error) {
      errors = { save: error instanceof Error ? error.message : t("Could not save this job.") }
    }
  }
</script>

{#if id && !job}
  <ErrorPage code="404" />
{:else}
  <div class={pageStack}>
    <PageHeader back={{ to: back, label: job ? job.title : t("Hiring") }}
      title={job ? t("Edit job") : t("Create job")}
      description={job ? job.title : t("Describe the role, then publish it when it’s ready for applicants.")} />
    <div class="grid items-start gap-[var(--fd-gap)] lg:grid-cols-[minmax(0,1fr)_minmax(16rem,20rem)]">
      <Card class="min-w-0">
        <form novalidate onsubmit={submit} class="flex flex-col gap-5">
          <CardHeader>
            <CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{t("Job details")}</CardTitle>
          </CardHeader>
          <CardContent class="grid gap-4 sm:grid-cols-2">
            <LabelledField label={t("Job title")} name="title" error={errors.title} class="sm:col-span-2">
              <Input name="title" value={draft.title} oninput={(event) => set("title", event.currentTarget.value)} dir="auto" placeholder={t("e.g. Implementation Specialist")} />
            </LabelledField>
            <LabelledField label={t("Department")}>
              <Choice label={t("Department")} value={draft.department} onChange={(value) => set("department", value)} options={departments.map((name) => ({ value: name, label: t(name) }))} />
            </LabelledField>
            <LabelledField label={t("Location")} name="location" error={errors.location}>
              <Input name="location" value={draft.location} oninput={(event) => set("location", event.currentTarget.value)} dir="auto" />
            </LabelledField>
            <LabelledField label={t("Employment type")}>
              <Choice label={t("Employment type")} value={draft.type} onChange={(value) => set("type", value as Job["type"])}
                options={(Object.keys(jobTypeName) as Job["type"][]).map((type) => ({ value: type, label: t(jobTypeName[type]) }))} />
            </LabelledField>
            <LabelledField label={t("Status")} hint={draft.status === "draft" ? t("Drafts are visible to your team only.") : undefined}>
              <Choice label={t("Status")} value={draft.status} onChange={(value) => set("status", value as Job["status"])}
                options={(Object.keys(jobStatusName) as Job["status"][]).map((status) => ({ value: status, label: t(jobStatusName[status]) }))} />
            </LabelledField>
            <LabelledField label={t("Hiring manager")} error={errors.hiringManagerId} class="sm:col-span-2">
              <Choice label={t("Hiring manager")} value={draft.hiringManagerId || null} onChange={(value) => set("hiringManagerId", value)}
                placeholder={t("Choose a hiring manager")} options={managers.map((member) => ({ value: member.id, label: `${member.name} · ${translate(t.language, member.title)}` }))} />
            </LabelledField>
            <LabelledField label={t("Description")} name="description" error={errors.description} hint={t("What the person will do and who they’ll work with.")} class="sm:col-span-2">
              <Textarea name="description" rows={7} value={draft.description} oninput={(event) => set("description", event.currentTarget.value)} dir="auto" />
            </LabelledField>
            {#if errors.save}<p role="alert" class="text-[13px] text-destructive sm:col-span-2">{errors.save}</p>{/if}
          </CardContent>
          <CardFooter class="justify-end gap-2 border-t border-border pt-4">
            <LinkButton variant="ghost" link={linkProps(router, back)}>{t("Cancel")}</LinkButton>
            <Button type="submit" variant="primary" data-agent-confirm={job ? `Saves changes to the ${job.title} job` : `Creates the ${draft.title.trim() || "new"} job`}>
              {job ? t("Save job") : t("Create job")}
            </Button>
          </CardFooter>
        </form>
      </Card>
      <Card class="min-w-0">
        {#snippet render({ props, state, children })}<aside {...props}>{@render children?.(state)}</aside>{/snippet}
        <CardHeader>
          <CardTitle>{#snippet render({ props, state, children })}<h2 {...props}>{@render children?.(state)}</h2>{/snippet}{t("Listing preview")}</CardTitle>
        </CardHeader>
        <CardContent class="flex flex-col gap-3">
          <div class="flex flex-wrap items-center gap-2">
            <JobStatus status={draft.status} /><Badge variant="outline">{t(jobTypeName[draft.type])}</Badge>
          </div>
          <p class="text-[15px] font-semibold tracking-tight" dir="auto">{draft.title.trim() || t("Job title")}</p>
          <p class="text-[13px] text-muted-foreground">{translate(t.language, draft.department)} · <bdi>{translate(t.language, draft.location.trim()) || "—"}</bdi></p>
          <p class="line-clamp-5 text-[13px] leading-relaxed text-muted-foreground" dir="auto">{draft.description.trim() || t("The description appears here as applicants will read it.")}</p>
        </CardContent>
      </Card>
    </div>
  </div>
{/if}
