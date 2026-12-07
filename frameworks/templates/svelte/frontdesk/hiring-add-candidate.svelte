<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"
  import { Input } from "$lib/components/keyframery/input"

  import type { Candidate, Job } from "./data"
  import { sourceName, stamp } from "./hiring-kit"
  import { translate, useT } from "./i18n"
  import { Choice, LabelledField } from "./kit"
  import { useStore } from "./store.svelte"
  import { fill } from "./team-strings"

  let { job, close }: { job: Job; close: () => void } = $props()
  const store = useStore()
  const t = useT()
  let draft = $state({ name: "", email: "", location: "", source: "careers" as Candidate["source"] })
  let errors = $state<Partial<Record<"name" | "email" | "save", string>>>({})
  let open = $state(true)

  function set<K extends keyof typeof draft>(key: K, value: typeof draft[K]) {
    draft[key] = value
    errors = {}
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    const email = draft.email.trim().toLowerCase()
    const next: typeof errors = {}
    if (!draft.name.trim()) next.name = t("Enter the candidate’s name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) next.email = t("Enter a valid email address.")
    else if (store.state.candidates.some((candidate) => candidate.jobId === job.id && candidate.email === email)) next.email = t("This person has already applied for this job.")
    if (Object.keys(next).length) { errors = next; return }
    try {
      const at = stamp()
      store.actions.createCandidate({
        jobId: job.id, name: draft.name.trim(), email, stage: "applied", source: draft.source,
        location: draft.location.trim() || job.location, appliedAt: at, updatedAt: at, notes: "", attachments: [],
      })
      open = false
    } catch (error) {
      errors = { save: error instanceof Error ? error.message : t("Could not add this candidate.") }
    }
  }
</script>

<Dialog bind:open onOpenChangeComplete={(next) => { if (!next) close() }}>
  <DialogBackdrop />
  <DialogContent class="[--dialog-width:480px]">
    <form novalidate onsubmit={submit} class="flex flex-col gap-4">
      <DialogHeader>
        <DialogTitle>{t("Add candidate")}</DialogTitle>
        <DialogDescription>{fill(t("They start in Applied for {job}."), { job: job.title })}</DialogDescription>
      </DialogHeader>
      <LabelledField label={t("Full name")} name="name" error={errors.name}>
        <Input value={draft.name} oninput={(event) => set("name", event.currentTarget.value)} dir="auto" autocomplete="off" />
      </LabelledField>
      <LabelledField label={t("Email")} name="email" error={errors.email}>
        <Input value={draft.email} oninput={(event) => set("email", event.currentTarget.value)} dir="ltr" inputmode="email" autocomplete="off" />
      </LabelledField>
      <div class="grid gap-4 sm:grid-cols-2">
        <LabelledField label={t("Location")} name="location" hint={t("Leave empty to use the job’s location.")}>
          <Input value={draft.location} oninput={(event) => set("location", event.currentTarget.value)} dir="auto" placeholder={translate(t.language, job.location)} />
        </LabelledField>
        <LabelledField label={t("Source")}>
          <Choice label={t("Source")} value={draft.source} onChange={(value) => set("source", value as Candidate["source"])}
            options={(Object.keys(sourceName) as Candidate["source"][]).map((source) => ({ value: source, label: t(sourceName[source]) }))} />
        </LabelledField>
      </div>
      {#if errors.save}<p role="alert" class="text-[13px] text-destructive">{errors.save}</p>{/if}
      <DialogFooter>
        <DialogClose>
          {#snippet render({ props, state, children })}<Button {...props} variant="ghost">{@render children?.(state)}</Button>{/snippet}
          {t("Cancel")}
        </DialogClose>
        <Button type="submit" variant="primary" data-agent-confirm={`Adds ${draft.name.trim() || "a candidate"} to the ${job.title} pipeline`}>{t("Add candidate")}</Button>
      </DialogFooter>
    </form>
  </DialogContent>
</Dialog>
