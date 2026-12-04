<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Checkbox } from "$lib/components/keyframery/checkbox"
  import { Input } from "$lib/components/keyframery/input"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import Rules from "./auth-password-rules.svelte"
  import { auth, isEmail, passwordRules } from "./auth-service"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const router = useRouter()
  const store = useStore()
  let form = $state({ name: "", email: "", password: "" })
  let agreed = $state(false)
  let errors = $state<Record<string, string>>({})
  let busy = $state(false)

  function set(key: keyof typeof form, value: string) {
    form[key] = value
    errors[key] = ""
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (!form.name.trim()) next.name = "Enter your name."
    if (!isEmail(form.email)) next.email = "Enter your email, like you@example.com."
    const failed = passwordRules.find((rule) => !rule.test(form.password))
    if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
    if (!agreed) next.terms = "Agree to the terms to continue."
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const email = form.email.trim().toLowerCase()
    const name = form.name.trim()
    const result = await auth.register(store.state, name, email, form.password)
    busy = false
    if (!result.ok) {
      errors = { [result.field ?? "email"]: result.error }
      return
    }
    store.actions.register(name, email)
    router.navigate("/")
  }
</script>

<AuthFrame title="Create your account" description="Run your shop's orders, prints and customers in one place. Free for 14 days.">
  {#snippet footer()}
    Already have an account? <AuthLink to="/sign-in">Sign in</AuthLink>
  {/snippet}
  <form onsubmit={submit} novalidate class="flex flex-col gap-4">
    <LabelledField label="Your name" error={errors.name}>
      <Input autocomplete="name" autofocus data-page-autofocus value={form.name} onValueChange={(value) => set("name", value)} />
    </LabelledField>
    <LabelledField label="Work email" error={errors.email}>
      <Input type="email" autocomplete="email" value={form.email} onValueChange={(value) => set("email", value)} />
    </LabelledField>
    <div class="flex flex-col gap-2">
      <Password label="Password" autocomplete="new-password" value={form.password} onChange={(value) => set("password", value)} error={errors.password} />
      <Rules password={form.password} />
    </div>
    <div class="flex flex-col gap-1.5">
      <!-- The Keyframery checkbox contains the native input associated with this label. -->
      <!-- svelte-ignore a11y_label_has_associated_control -->
      <label class="flex items-start gap-2.5 text-[13px]">
        <Checkbox checked={agreed} onCheckedChange={(next) => { agreed = next === true; errors.terms = "" }} class="mt-0.5" />
        <span class="text-muted-foreground">I agree to the terms of service and the privacy policy.</span>
      </label>
      {#if errors.terms}<p class="text-[12px] text-destructive">{errors.terms}</p>{/if}
    </div>
    <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full">
      {busy ? "Creating your account…" : "Create account"}
    </Button>
  </form>
</AuthFrame>
