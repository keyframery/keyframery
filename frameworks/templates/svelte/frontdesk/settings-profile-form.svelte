<script lang="ts">
  import { Upload } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { FileInput, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { Input } from "$lib/components/keyframery/input"
  import { Textarea } from "$lib/components/keyframery/textarea"

  import { isEmail } from "./auth-service"
  import type { Member } from "./data"
  import { useT } from "./i18n"
  import { Choice, icon, LabelledField, PersonAvatar } from "./kit"
  import { FormCard } from "./settings-kit"
  import { useStore } from "./store.svelte"

  const TIMEZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Dublin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore"]
    .map((value) => ({ value, label: value.split("/")[1].replaceAll("_", " ") }))

  const profileFrom = (person: Member, timezone: string) => ({
    name: person.name, email: person.email, title: person.title, phone: person.phone ?? "", bio: person.bio ?? "", timezone: person.timezone ?? timezone,
  })
  type Draft = ReturnType<typeof profileFrom>

  let { person }: { person: Member } = $props()
  const store = useStore()
  const t = useT()
  let profile = $derived(profileFrom(person, store.state.settings.timezone))
  let draft = $state(untrack(() => profile))
  let errors = $state<Partial<Record<keyof Draft, string>>>({})
  let photoError = $state("")
  let dirty = $derived((Object.keys(draft) as (keyof Draft)[]).some((key) => draft[key] !== profile[key]))

  function update(key: keyof Draft, value: string) {
    draft = { ...draft, [key]: value }
    errors = { ...errors, [key]: "" }
  }
  function save() {
    const clean = { ...draft, name: draft.name.trim(), email: draft.email.trim().toLowerCase(), title: draft.title.trim(), phone: draft.phone.trim(), bio: draft.bio.trim() }
    const next: typeof errors = {}
    if (!clean.name) next.name = t("Enter your name.")
    if (!isEmail(clean.email)) next.email = t("Enter a valid email address.")
    else if (store.state.team.some((member) => member.id !== person.id && member.email.toLowerCase() === clean.email)) next.email = t("A teammate already uses that address.")
    errors = next
    if (Object.keys(next).length) return
    store.actions.updateProfile(clean)
    draft = clean
  }
  function choosePhoto(files: File[]) {
    const [file] = files
    if (!file) return
    photoError = ""
    const next = URL.createObjectURL(file)
    store.actions.updateProfile({ avatar: next })
    if (person.avatar?.startsWith("blob:")) URL.revokeObjectURL(person.avatar)
  }
  let timezones = $derived(TIMEZONES.some(({ value }) => value === draft.timezone) ? TIMEZONES : [...TIMEZONES, { value: draft.timezone, label: draft.timezone }])
</script>

<FormCard
  title={t("Profile")}
  description={t("Shown to teammates across Larkspur.")}
  {dirty}
  confirm={`Saves the profile for ${person.name}`}
  onSave={save}
  onReset={() => { draft = profile; errors = {} }}
>
  <div class="flex flex-wrap items-center gap-4">
    <PersonAvatar {person} size="lg" />
    <div class="flex flex-col items-start gap-1.5">
      <FileInput
        accept={["image/jpeg", "image/png", "image/webp"]}
        maxSize={5_000_000}
        value={[]}
        data-agent-confirm={`Replaces the profile photo for ${person.name}`}
        onReject={() => (photoError = t("Choose a JPEG, PNG or WebP under 5 MB."))}
        onValueChange={choosePhoto}
      >
        <FileInputTrigger data-agent-confirm={`Replaces the profile photo for ${person.name}`}><Upload {...icon} />{t("Change photo")}</FileInputTrigger>
      </FileInput>
      {#if photoError}<span class="text-xs text-destructive" role="alert">{photoError}</span>{/if}
    </div>
  </div>
  <div class="grid gap-4 sm:grid-cols-2">
    <LabelledField label={t("Name")} error={errors.name}>
      <Input dir="auto" autocomplete="name" value={draft.name} maxlength={100} onValueChange={(value) => update("name", value)} />
    </LabelledField>
    <LabelledField label={t("Email")} error={errors.email}>
      <Input dir="ltr" type="email" autocomplete="email" value={draft.email} maxlength={254} onValueChange={(value) => update("email", value)} />
    </LabelledField>
    <LabelledField label={t("Job title")}>
      <Input dir="auto" autocomplete="organization-title" value={draft.title} maxlength={100} onValueChange={(value) => update("title", value)} />
    </LabelledField>
    <LabelledField label={t("Phone")}>
      <Input dir="ltr" type="tel" autocomplete="tel" value={draft.phone} maxlength={40} onValueChange={(value) => update("phone", value)} />
    </LabelledField>
    <LabelledField label={t("Time zone")}>
      <Choice label={t("Time zone")} value={draft.timezone} options={timezones} onChange={(value) => update("timezone", value)} />
    </LabelledField>
    <LabelledField label={t("Bio")} class="sm:col-span-2">
      <Textarea dir="auto" value={draft.bio} maxlength={300} rows={3} oninput={(event) => update("bio", event.currentTarget.value)} class="resize-y" />
    </LabelledField>
  </div>
</FormCard>
