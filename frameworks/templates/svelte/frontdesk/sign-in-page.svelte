<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"

  import { currentAgentSource } from "./agent"
  import { authAddress, authDestination } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import { auth, DEMO_MODE, DEMO_PASSWORD, isEmail } from "./auth-service"
  import SocialSignIn from "./auth-social.svelte"
  import { demoMember } from "./data"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const t = useT()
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
    if (!isEmail(email)) next.email = t("Enter your email, like you@example.com.")
    if (!password) next.password = t("Enter your password.")
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const source = currentAgentSource()
    const result = await auth.signIn(store.state, email, password)
    busy = false
    if (!result.ok) {
      errors = { [result.field ?? "password"]: t(result.error) }
      return
    }
    const destination = authDestination(router)
    const returnTo = destination === "/" ? "" : `&next=${encodeURIComponent(destination)}`
    if (result.verification) return router.navigate(authAddress(router, `/verify-email?challenge=${result.verification}${returnTo}`))
    if (result.challenge) return router.navigate(authAddress(router, `/two-step?challenge=${result.challenge}${returnTo}`))
    withSource(source, () => store.actions.signIn(result.memberId))
    router.navigate(destination)
  }
</script>

<AuthFrame layouts title={t("Sign in")} description={t("to the {workspace} workspace").replace("{workspace}", () => store.state.settings.name)}>
  {#snippet footer()}
    {t("New to Larkspur?")} <AuthLink to="/sign-up">{t("Create an account")}</AuthLink>
  {/snippet}
  <form onsubmit={submit} novalidate class="flex flex-col gap-4">
    <LabelledField label={t("Email")} error={errors.email}>
      <Input type="email" autocomplete="username" dir="ltr" autofocus data-page-autofocus value={email} onValueChange={(value) => { email = value; errors = {} }} />
    </LabelledField>
    <Password
      label={t("Password")}
      autocomplete="current-password"
      value={password}
      onChange={(value) => { password = value; errors = {} }}
      error={errors.password}
    />
    <div class="-mt-1 flex justify-end">
      <AuthLink to={`/forgot-password${isEmail(email) ? `?email=${encodeURIComponent(email)}` : ""}`}>{t("Forgot your password?")}</AuthLink>
    </div>
    <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full" data-agent-confirm={`Signs in to ${store.state.settings.name} as ${email.trim() || "the specified account"}`}>
      {busy ? t("Signing in…") : t("Sign in")}
    </Button>
  </form>
  {#if DEMO_MODE}
    <div class="flex items-center justify-between gap-3 rounded-[12px] bg-muted/70 px-3.5 py-3 text-[12px]">
      <span class="text-muted-foreground">
        {t("Sample login")} · <bdi class="font-medium text-foreground">{demoMember.email}</bdi><br />{t("Password")} · <bdi class="font-medium text-foreground">{DEMO_PASSWORD}</bdi>
      </span>
      <Button size="sm" onclick={() => { email = demoMember.email; password = DEMO_PASSWORD; errors = {} }}>
        {t("Fill in")}
      </Button>
    </div>
  {/if}
  <SocialSignIn />
</AuthFrame>
