<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"

  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Input } from "$lib/components/keyframery/input"

  import { currentAgentSource } from "./agent"
  import { authAddress } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import Rules from "./auth-rules.svelte"
  import { auth, isEmail, passwordRules } from "./auth-service"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { SeatLimitError, useStore } from "./store.svelte"

  const t = useT()
  const store = useStore()
  const router = useRouter()
  let form = $state({ name: "", email: "", password: "" })
  let agreed = $state(false)
  let errors = $state<Record<string, string>>({})
  let busy = $state(false)
  const set = (key: keyof typeof form, value: string) => {
    form[key] = value
    errors = { ...errors, [key]: "", form: "" }
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const { name, email: address, password } = form
    const next: Record<string, string> = {}
    if (!name.trim()) next.name = t("Enter your name.")
    if (!isEmail(address)) next.email = t("Enter your email, like you@example.com.")
    const failed = passwordRules.find((rule) => !rule.test(password))
    if (failed) next.password = t("Your password doesn't meet the requirements below.")
    if (!agreed) next.terms = t("Agree to the terms to continue.")
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const email = address.trim().toLowerCase()
    const source = currentAgentSource()
    const result = await auth.register(store.state, email)
    busy = false
    if (!result.ok) {
      errors = { [result.field ?? "email"]: t(result.error) }
      return
    }
    try {
      const member = withSource(source, () => store.actions.registerMember({ name: name.trim(), email, password }))
      router.navigate(authAddress(router, `/verify-email?challenge=${auth.issueVerification(member.id)}`))
    } catch (error) {
      if (!(error instanceof Error)) throw error
      errors = { form: error instanceof SeatLimitError ? t("This workspace is full. Ask an admin for a seat.") : error.message }
    }
  }
</script>

<AuthFrame layouts title={t("Create your account")} description={t("Manage scheduling, customer relationships and billing for your clinics.")}>
  {#snippet footer()}
    {t("Already have an account?")} <AuthLink to="/sign-in">{t("Sign in")}</AuthLink>
  {/snippet}
  <form onsubmit={submit} novalidate class="flex flex-col gap-4">
    <LabelledField label={t("Your name")} error={errors.name}>
      <Input autocomplete="name" autofocus data-page-autofocus value={form.name} onValueChange={(value) => set("name", value)} />
    </LabelledField>
    <LabelledField label={t("Work email")} error={errors.email}>
      <Input type="email" autocomplete="email" dir="ltr" value={form.email} onValueChange={(value) => set("email", value)} />
    </LabelledField>
    <div class="flex flex-col gap-2">
      <Password label={t("Password")} autocomplete="new-password" value={form.password} onChange={(value) => set("password", value)} error={errors.password} />
      <Rules password={form.password} />
    </div>
    <div class="flex flex-col gap-1.5">
      <label class="flex items-start gap-2.5 text-[13px]">
        <Checkbox checked={agreed} onCheckedChange={(next) => { agreed = next === true; errors = { ...errors, terms: "" } }} class="mt-0.5" />
        <span class="text-muted-foreground">{t("I agree to the workspace terms.")}</span>
      </label>
      {#if errors.terms}<p role="alert" class="text-[12px] text-destructive">{errors.terms}</p>{/if}
      <AuthLink to="/terms?from=sign-up">{t("Read the workspace terms")}</AuthLink>
    </div>
    {#if errors.form}<p role="alert" class="text-[12px] text-destructive">{errors.form}</p>{/if}
    <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full" data-agent-confirm={`Creates a Larkspur account for ${form.name.trim() || form.email.trim()}`}>
      {busy ? t("Creating your account…") : t("Create account")}
    </Button>
  </form>
</AuthFrame>
