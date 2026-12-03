<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import Password from "./auth-password.svelte"
  import Rules from "./auth-password-rules.svelte"
  import { auth, passwordRules } from "./auth-service"
  import { useRouter } from "./router.svelte"
  import { toaster } from "./store.svelte"

  const router = useRouter()
  let email = $derived(router.query.get("email") ?? "")
  let token = $derived(router.query.get("token") ?? "")
  let password = $state("")
  let confirm = $state("")
  let errors = $state<Record<string, string>>({})
  let busy = $state(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const next: Record<string, string> = {}
    const failed = passwordRules.find((rule) => !rule.test(password))
    if (failed) next.password = `Your password needs ${failed.label.toLowerCase()}.`
    if (confirm !== password) next.confirm = "The two passwords don't match."
    errors = next
    if (Object.keys(next).length) return
    busy = true
    const result = await auth.resetPassword(email, token, password)
    busy = false
    if (!result.ok) {
      errors = { password: result.error }
      return
    }
    toaster.success("Password changed", { description: "Sign in with your new password." })
    router.navigate(`/sign-in?email=${encodeURIComponent(email)}`)
  }
</script>

{#snippet footer()}
  <AuthLink to="/sign-in">Back to sign in</AuthLink>
{/snippet}

{#if !token}
  <AuthFrame title="This link doesn't work" description="It may be incomplete or too old. Ask for a new one." {footer}>
    <AuthLink to="/forgot-password" variant="primary" size="lg">Send a new link</AuthLink>
  </AuthFrame>
{:else}
  <AuthFrame title="Choose a new password" description={email ? `For ${email}.` : "For your account."} {footer}>
    <form onsubmit={submit} novalidate class="flex flex-col gap-4">
      <div class="flex flex-col gap-2">
        <Password autoFocusOnArrival label="New password" autocomplete="new-password" value={password} onChange={(value) => { password = value; errors = {} }} error={errors.password} />
        <Rules {password} />
      </div>
      <Password label="Repeat the password" autocomplete="new-password" value={confirm} onChange={(value) => { confirm = value; errors = {} }} error={errors.confirm} />
      <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full">
        {busy ? "Saving…" : "Save and sign in"}
      </Button>
    </form>
  </AuthFrame>
{/if}
