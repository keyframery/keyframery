<script lang="ts">
  import { MailCheck } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Input } from "$lib/components/keyframery/input"

  import { authAddress } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import { auth, isEmail } from "./auth-service"
  import { useT } from "./i18n"
  import { LabelledField } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { useStore } from "./store.svelte"

  const t = useT()
  const router = useRouter()
  const store = useStore()
  let email = $state(untrack(() => router.query.get("email") ?? ""))
  let error = $state<string | null>(null)
  let busy = $state(false)
  let sent = $state<{ email: string; token?: string } | null>(null)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (busy) return
    const address = email.trim()
    if (!isEmail(address)) {
      error = t("Enter your email, like you@example.com.")
      return
    }
    busy = true
    const result = await auth.requestReset(store.state, address)
    busy = false
    if (!result.ok) {
      error = t(result.error)
      return
    }
    sent = { email: address, token: result.token }
  }
</script>

{#snippet backToSignIn()}<AuthLink to="/sign-in">{t("Back to sign in")}</AuthLink>{/snippet}

{#if sent}
  {@const delivered = sent}
  <AuthFrame layouts title={t("Check your email")} footer={backToSignIn}>
    {#snippet description()}
      {t("If an account exists for this email, a reset link is on its way. It works for one hour.")}<br />
      <bdi class="font-medium text-foreground">{delivered.email}</bdi>
    {/snippet}
    <!-- Demo aid: this reveals whether an account exists. Remove it when sending real email. -->
    {#if delivered.token}
      <div class="flex items-start gap-3 rounded-[12px] bg-muted/70 p-3.5 text-[13px]">
        <MailCheck size={18} strokeWidth={1.75} aria-hidden="true" class="mt-0.5 shrink-0 text-muted-foreground" />
        <span class="flex flex-col gap-2">
          <span class="text-muted-foreground">{t("Open the sample link to continue without email.")}</span>
          <LinkButton size="sm" class="self-start" link={linkProps(router, authAddress(router, `/reset-password?token=${delivered.token}`))}>
            {t("Open the reset link")}
          </LinkButton>
        </span>
      </div>
    {/if}
    <Button variant="ghost" onclick={() => (sent = null)}>
      {t("Use a different email")}
    </Button>
  </AuthFrame>
{:else}
  <AuthFrame layouts title={t("Reset your password")} description={t("Enter the email you sign in with and we'll send you a link.")} footer={backToSignIn}>
    <form onsubmit={submit} novalidate class="flex flex-col gap-4">
      <LabelledField label={t("Email")} {error}>
        <Input type="email" autocomplete="username" dir="ltr" autofocus data-page-autofocus value={email} onValueChange={(value) => { email = value; error = null }} />
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" disabled={busy} class="w-full" data-agent-confirm={`Requests a sample password reset link for ${email.trim()}`}>
        {busy ? t("Sending…") : t("Send the link")}
      </Button>
    </form>
  </AuthFrame>
{/if}
