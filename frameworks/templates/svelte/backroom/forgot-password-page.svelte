<script lang="ts">
  import { MailCheck } from "@lucide/svelte"
  import { untrack } from "svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import { auth, isEmail } from "./auth-service"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"

  const router = useRouter()
  let email = $state(untrack(() => router.query.get("email") ?? ""))
  let error = $state<string | null>(null)
  let busy = $state(false)
  let sent = $state(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    if (!isEmail(email)) {
      error = "Enter your email, like you@example.com."
      return
    }
    busy = true
    const result = await auth.requestReset(email)
    busy = false
    if (!result.ok) {
      error = result.error
      return
    }
    sent = true
  }
</script>

{#snippet footer()}
  <AuthLink to="/sign-in">Back to sign in</AuthLink>
{/snippet}

{#if sent}
  <AuthFrame title="Check your email" {footer}>
    {#snippet description()}
      If there's an account for <span class="font-medium text-foreground">{email.trim()}</span>, a link to reset the password is on its way. It works for one hour.
    {/snippet}
    <div class="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
      <MailCheck size={18} strokeWidth={1.75} aria-hidden="true" class="mt-0.5 shrink-0 text-muted-foreground" />
      <span class="flex flex-col gap-2">
        <span class="text-muted-foreground">This sample store has no real email. Open the link the email would hold:</span>
        <AuthLink size="sm" variant="default" class="self-start" to={`/reset-password?token=demo&email=${encodeURIComponent(email.trim())}`}>
          Open the reset link
        </AuthLink>
      </span>
    </div>
    <Button variant="ghost" onclick={() => sent = false}>Use a different email</Button>
  </AuthFrame>
{:else}
  <AuthFrame title="Reset your password" description="Enter the email you sign in with and we'll send you a link." {footer}>
    <form onsubmit={submit} novalidate class="flex flex-col gap-4">
      <LabelledField label="Email" {error}>
        <Input type="email" autocomplete="username" autofocus data-page-autofocus value={email} onValueChange={(value) => { email = value; error = null }} />
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full">
        {busy ? "Sending…" : "Send the link"}
      </Button>
    </form>
  </AuthFrame>
{/if}
