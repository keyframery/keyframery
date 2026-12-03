<script lang="ts">
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import { auth, DEMO_PASSWORD, isEmail } from "./auth-service"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  let email = $state(untrack(() => router.query.get("email") ?? ""))
  let password = $state("")
  let errors = $state<Record<string, string>>({})
  let busy = $state(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    if (!isEmail(email)) next.email = "Enter your email, like you@example.com."
    if (!password) next.password = "Enter your password."
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const result = await auth.signIn(store.state, email, password)
    busy = false
    if (!result.ok) {
      errors = { [result.field ?? "password"]: result.error }
      return
    }
    if (result.needsCode) return router.navigate(`/verify?member=${result.memberId}`)
    store.actions.signIn(result.memberId)
    router.navigate("/")
  }
</script>

<AuthFrame title="Sign in" description={`to the ${store.state.settings.name} admin`}>
  {#snippet footer()}
    New to Backroom? <AuthLink to="/sign-up">Create an account</AuthLink>
  {/snippet}
  <form onsubmit={submit} novalidate class="flex flex-col gap-4">
    <LabelledField label="Email" error={errors.email}>
      <Input type="email" autocomplete="username" autofocus data-page-autofocus value={email} onValueChange={(value) => { email = value; errors = {} }} />
    </LabelledField>
    <Password
      label="Password"
      autocomplete="current-password"
      value={password}
      onChange={(value) => { password = value; errors = {} }}
      error={errors.password}
    />
    <div class="-mt-1 flex justify-end">
      <AuthLink to={`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ""}`}>Forgot your password?</AuthLink>
    </div>
    <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full">
      {busy ? "Signing in…" : "Sign in"}
    </Button>
  </form>
  <div class="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
    <span class="text-muted-foreground">
      Sample login: <span class="font-medium text-foreground">niamh@tidelineprints.com</span>, password <span class="font-medium text-foreground">{DEMO_PASSWORD}</span>
    </span>
    <Button size="sm" onclick={() => { email = "niamh@tidelineprints.com"; password = DEMO_PASSWORD; errors = {} }}>
      Fill in
    </Button>
  </div>
</AuthFrame>
