<script lang="ts">
  import { withSource } from "@ui-sdk/svelte/observe"

  import { Button } from "$lib/components/keyframery/button"

  import { currentAgentSource } from "./agent"
  import { authAddress } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import Rules from "./auth-rules.svelte"
  import { auth, passwordRules } from "./auth-service"
  import { useT } from "./i18n"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"

  const t = useT()
  const store = useStore()
  const router = useRouter()
  let token = $derived(router.query.get("token") ?? "")
  let email = $derived(auth.challengeMember(store.state, token, "reset")?.email ?? "")
  let password = $state("")
  let confirm = $state("")
  let errors = $state<Record<string, string>>({})
  let busy = $state(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const submitted = password
    const next: Record<string, string> = {}
    const failed = passwordRules.find((rule) => !rule.test(submitted))
    if (failed) next.password = t("Your password doesn't meet the requirements below.")
    if (confirm !== submitted) next.confirm = t("The two passwords don't match.")
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const source = currentAgentSource()
    const result = await auth.resetPassword(store.state, token)
    busy = false
    if (!result.ok) {
      errors = { password: t(result.error) }
      return
    }
    withSource(source, () => store.actions.setPassword(result.email, submitted))
    toaster.success(t("Password changed"), { description: t("Sign in with your new password.") })
    router.navigate(authAddress(router, `/sign-in?email=${encodeURIComponent(result.email)}`))
  }
</script>

{#snippet backToSignIn()}<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>{/snippet}

{#if !email}
  <AuthFrame layouts title={t("This link doesn't work")} description={t("It may be incomplete or too old. Ask for a new one.")} footer={backToSignIn}>
    <LinkButton variant="primary" size="lg" link={linkProps(router, authAddress(router, "/forgot-password"))}>
      {t("Send a new link")}
    </LinkButton>
  </AuthFrame>
{:else}
  <AuthFrame layouts title={t("Choose a new password")} footer={backToSignIn}>
    {#snippet description()}{t("For your account")} · <bdi>{email}</bdi>{/snippet}
    <form onsubmit={submit} novalidate class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <Password autoFocusOnArrival label={t("New password")} autocomplete="new-password" value={password} onChange={(value) => { password = value; errors = {} }} error={errors.password} />
        <Rules {password} />
      </div>
      <Password label={t("Repeat the password")} autocomplete="new-password" value={confirm} onChange={(value) => { confirm = value; errors = {} }} error={errors.confirm} />
      <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full" data-agent-confirm={`Resets the password for ${email || "the specified account"}`}>
        {busy ? t("Saving…") : t("Save and sign in")}
      </Button>
    </form>
  </AuthFrame>
{/if}
