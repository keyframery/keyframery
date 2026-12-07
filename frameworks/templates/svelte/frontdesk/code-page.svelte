<script lang="ts">
  /* The two-step code after a password, and the code that verifies a new email. */
  import { ArrowLeft } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "$lib/components/keyframery/otp-input"

  import { currentAgentSource } from "./agent"
  import { authAddress, authDestination } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import { auth, checkSecondFactor, DEMO_CODE, DEMO_MODE } from "./auth-service"
  import { demoMember, type Member } from "./data"
  import { useT } from "./i18n"
  import { count, fill } from "./format"
  import { icon, LabelledField } from "./kit"
  import LinkButton from "./link-button.svelte"
  import { linkProps, useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"

  let { kind }: { kind: "two-step" | "verify-email" } = $props()
  const t = useT()
  const store = useStore()
  const router = useRouter()
  let challenge = $derived(router.query.get("challenge") ?? "")
  let preview = $derived(!challenge && store.state.session?.memberId === demoMember.id && !store.state.session.locked)
  let challengeRevision = $state(0)
  let verification = $state.raw<{ challenge: string; kind: typeof kind; member: Member } | null>(null)
  let member = $derived.by(() => {
    void challengeRevision
    if (verification?.challenge === challenge && verification.kind === kind) return verification.member
    return preview ? demoMember : auth.challengeMember(store.state, challenge, kind)
  })
  let emailCode = $derived(kind === "verify-email")
  let code = $state("")
  let error = $state<string | null>(null)
  let busy = $derived(verification !== null)
  let resendIn = $state(30)
  let resending = $state(false)

  $effect(() => {
    code = ""
    error = null
    verification = null
    resending = false
    resendIn = 30
    if (challenge) return auth.watchChallenge(challenge, () => { challengeRevision = untrack(() => challengeRevision) + 1 })
  })

  $effect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => (resendIn -= 1), 1000)
    return () => clearTimeout(timer)
  })

  async function check(value: string) {
    if (!member || value.length < 6 || busy) return
    if (preview) {
      const valid = emailCode ? DEMO_MODE && value === DEMO_CODE : await checkSecondFactor(value)
      if (valid) router.navigate(authDestination(router))
      else error = t("That code isn't right. Check it and try again.")
      return
    }
    // A successful code revokes its challenge before the verified session is written.
    // Keep the approved button connected until that write has completed.
    const attempt = { challenge, kind, member }
    verification = attempt
    const source = currentAgentSource()
    try {
      const result = await auth.verifyCode(store.state, attempt.challenge, value, attempt.kind)
      if (verification !== attempt || attempt.challenge !== challenge || attempt.kind !== kind) return
      if (!result.ok) {
        error = t(result.error)
        code = ""
        return
      }
      withSource(source, () => attempt.kind === "verify-email" ? store.actions.verifyEmail(result.memberId) : store.actions.signIn(result.memberId))
    } catch (failure) {
      if (!(failure instanceof Error)) throw failure
      if (verification === attempt) error = failure.message
      return
    } finally {
      if (verification === attempt) verification = null
    }
    router.navigate(authDestination(router))
  }

  async function resend() {
    if (!preview) {
      resending = true
      const token = challenge
      const result = await auth.resendCode(store.state, token, kind)
      if (token !== challenge) return
      resending = false
      if (!result.ok) {
        error = t(result.error)
        return
      }
    }
    resendIn = 30
    toaster.success(t("A new code is on its way"), { description: t("Use the sample code on this screen.") })
  }
</script>

{#if !member}
  <AuthFrame layouts title={t(emailCode ? "This verification has expired" : "This sign-in has expired")} description={error ?? t("Start again with your email and password.")}>
    <LinkButton variant="primary" size="lg" link={linkProps(router, authAddress(router, "/sign-in"))}>
      {t("Back to sign in")}
    </LinkButton>
  </AuthFrame>
{:else}
  <AuthFrame layouts title={emailCode ? t("Verify your email") : t("Enter your code")}>
    {#snippet description()}
      {emailCode ? t("Enter the six-digit code sent to") : t("Enter the six-digit code from your authenticator app for")}
      <bdi class="font-medium text-foreground">{member.email}</bdi>.
    {/snippet}
    {#snippet footer()}
      <AuthLink to="/sign-in">
        <ArrowLeft {...icon} size={14} class="rtl:-scale-x-100" /> {t("Use a different account")}
      </AuthLink>
    {/snippet}
    <form novalidate class="flex flex-col gap-4" onsubmit={(event) => { event.preventDefault(); void check(code) }}>
      <LabelledField label={t("Code")} {error}>
        <OTPInput data-agent-confirm={`Verifies the sign-in for ${member.name}`} maxLength={6} pattern="digits" inputmode="numeric" value={code} autoComplete="one-time-code" autofocus data-page-autofocus onValueChange={(value) => { code = value; error = null }} dir="ltr" aria-label={t("Six-digit code")}>
          <OTPInputGroup>
            <OTPInputSlot index={0} />
            <OTPInputSlot index={1} />
            <OTPInputSlot index={2} />
          </OTPInputGroup>
          <OTPInputSeparator />
          <OTPInputGroup>
            <OTPInputSlot index={3} />
            <OTPInputSlot index={4} />
            <OTPInputSlot index={5} />
          </OTPInputGroup>
        </OTPInput>
      </LabelledField>
      <Button variant="primary" size="lg" type="submit" disabled={busy || code.length < 6} class="w-full" data-agent-confirm={`Verifies the sign-in for ${member.name}`}>
        {busy ? t("Checking…") : t("Verify")}
      </Button>
    </form>
    <div class="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
      {#if DEMO_MODE}
        <span>{t("Sample code:")} <bdi class="font-medium text-foreground">{DEMO_CODE}</bdi></span>
      {/if}
      <Button size="sm" variant="ghost" disabled={resendIn > 0 || resending} data-agent-confirm={`Requests a new sample code for ${member.name}`} onclick={resend}>
        {resendIn > 0 ? fill(t("Resend in {seconds}s"), { seconds: count(resendIn, t.language) }) : t("Resend code")}
      </Button>
    </div>
  </AuthFrame>
{/if}
