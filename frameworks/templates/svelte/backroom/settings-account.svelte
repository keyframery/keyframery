<script lang="ts">
  import { LogOut, ShieldCheck, Upload } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { FileInput, FileInputTrigger } from "$lib/components/keyframery/file-input"
  import { Input } from "$lib/components/keyframery/input"
  import { PasswordInput, PasswordInputControl, PasswordInputToggle } from "$lib/components/keyframery/password-input"
  import { Switch } from "$lib/components/keyframery/switch"

  import { auth, checkPassword, passwordRules } from "./auth"
  import { ago } from "./format"
  import { icon, LabelledField, PersonAvatar } from "./kit"
  import FormCard from "./settings-form-card.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { me, useStore } from "./store.svelte"

  const store = useStore()
  const { actions } = store
  const { setOpen } = useShellState()
  const person = $derived(me(store.state))
  const startingProfile = () => ({ name: person?.name ?? "", email: person?.email ?? "", title: person?.title ?? "" })
  let profile = $state(untrack(startingProfile))
  let errors = $state<Record<string, string>>({})
  let pw = $state({ current: "", next: "", confirm: "" })
  let pwErrors = $state<Record<string, string>>({})
  const dirty = $derived(!!person && (profile.name !== person.name || profile.email !== person.email || profile.title !== person.title))
  const photoFiles: File[] = []

  function saveProfile() {
    if (!person) return
    const next: Record<string, string> = {}
    if (!profile.name.trim()) next.name = "Enter your name."
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(profile.email)) next.email = "Enter an email address like you@example.com."
    else if (store.state.team.some((m) => m.email === profile.email.toLowerCase() && m.id !== person?.id)) next.email = "Someone on the team already uses this email."
    errors = next
    if (!Object.keys(next).length) actions.updateMember(person.id, { name: profile.name.trim(), email: profile.email.trim().toLowerCase(), title: profile.title.trim() })
  }

  function savePassword() {
    if (!person) return
    const next: Record<string, string> = {}
    if (!checkPassword(person.email, pw.current)) next.current = "That isn't your current password."
    const failed = passwordRules.find((rule) => !rule.test(pw.next))
    if (failed) next.next = `The new password needs ${failed.label.toLowerCase()}.`
    else if (pw.next === pw.current) next.next = "Choose a password you haven't used here."
    if (pw.confirm !== pw.next) next.confirm = "The two new passwords don't match."
    pwErrors = next
    if (Object.keys(next).length) return
    auth.setPassword(person.email, pw.next)
    pw = { current: "", next: "", confirm: "" }
    actions.setAccount({}, "Password changed")
  }

  function updatePhoto(files: File[]) {
    if (files[0] && person) actions.updateMember(person.id, { avatar: URL.createObjectURL(files[0]) }, "Photo updated")
  }
</script>

{#snippet pass(key: keyof typeof pw, label: string, autoComplete: string)}
  <LabelledField {label} error={pwErrors[key]}>
    <PasswordInput {autoComplete} value={pw[key]} onValueChange={(value) => {
      pw[key] = value
      pwErrors[key] = ""
    }}>
      <PasswordInputControl aria-label={label} />
      <PasswordInputToggle aria-label={`Show ${label.toLowerCase()}`} />
    </PasswordInput>
  </LabelledField>
{/snippet}

{#if person}
  <FormCard title="Profile" description="How the team sees you, on orders and in notes." {dirty} onSave={saveProfile} onReset={() => { profile = startingProfile() }}>
    <div class="flex items-center gap-4">
      <PersonAvatar {person} size="lg" />
      <FileInput accept="image/jpeg,image/png,image/webp" maxSize={5_000_000} value={photoFiles} onValueChange={updatePhoto}>
        <FileInputTrigger>
          <Upload {...icon} />
          Change photo
        </FileInputTrigger>
      </FileInput>
    </div>
    <div class="grid gap-4 sm:grid-cols-2">
      <LabelledField label="Name" error={errors.name}>
        <Input value={profile.name} autocomplete="name" onValueChange={(name) => { profile.name = name }} />
      </LabelledField>
      <LabelledField label="Email" error={errors.email}>
        <Input type="email" value={profile.email} autocomplete="email" onValueChange={(email) => { profile.email = email }} />
      </LabelledField>
      <LabelledField label="Job title" class="sm:col-span-2">
        <Input value={profile.title} onValueChange={(title) => { profile.title = title }} />
      </LabelledField>
    </div>
  </FormCard>

  <FormCard title="Password" description="At least 8 characters, with a number and a symbol." dirty={!!(pw.current || pw.next || pw.confirm)} onSave={savePassword} saveLabel="Change password">
    <div class="grid gap-4 sm:grid-cols-2">
      <div class="sm:col-span-2 sm:max-w-[calc(50%-0.5rem)]">{@render pass("current", "Current password", "current-password")}</div>
      {@render pass("next", "New password", "new-password")}
      {@render pass("confirm", "Repeat the new password", "new-password")}
    </div>
  </FormCard>

  <Card>
    <CardHeader><CardTitle>Security</CardTitle></CardHeader>
    <CardContent class="flex flex-col gap-5">
      <!-- svelte-ignore a11y_label_has_associated_control (Switch renders a native control inside the label) -->
      <label class="flex items-center justify-between gap-4 text-[13px]">
        <span class="flex items-start gap-3">
          <ShieldCheck {...icon} class="mt-0.5 shrink-0 text-muted-foreground" />
          <span class="flex flex-col gap-0.5">
            <span class="font-medium">Two-step sign-in</span>
            <span class="text-[12px] text-muted-foreground">Ask for a six-digit code from your authenticator app after the password.</span>
          </span>
        </span>
        <Switch checked={store.state.account.twoStep} onCheckedChange={(next) => actions.setAccount({ twoStep: next === true }, next ? "Two-step sign-in is on" : "Two-step sign-in is off")} />
      </label>
      <div class="flex items-center justify-between gap-4 text-[13px]">
        <span class="flex items-start gap-3">
          <LogOut {...icon} class="mt-0.5 shrink-0 text-muted-foreground" />
          <span class="flex flex-col gap-0.5">
            <span class="font-medium">Sign out</span>
            <span class="text-[12px] text-muted-foreground">Signed in on this browser {ago(person.lastActive)}.</span>
          </span>
        </span>
        <Button onclick={() => setOpen("signOut", true)}>Sign out</Button>
      </div>
    </CardContent>
  </Card>
{/if}
