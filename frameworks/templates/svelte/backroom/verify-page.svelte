<script lang="ts">
  import { ArrowLeft } from "@lucide/svelte"
  import { Button } from "$lib/components/keyframery/button"
  import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "$lib/components/keyframery/otp-input"
  import AuthFrame from "./auth-frame.svelte"
  import AuthLink from "./auth-link.svelte"
  import { auth, DEMO_CODE } from "./auth-service"
  import { LabelledField } from "./kit"
  import { useRouter } from "./router.svelte"
  import { toaster, useStore } from "./store.svelte"

  const store = useStore()
  const router = useRouter()
  let memberId = $derived(router.query.get("member") ?? "")
  let member = $derived(store.state.team.find((m) => m.id === memberId))
  let code = $state("")
  let error = $state<string | null>(null)
  let busy = $state(false)
  let resendIn = $state(30)

  $effect(() => {
    if (resendIn <= 0) return
    const timer = setTimeout(() => resendIn -= 1, 1000)
    return () => clearTimeout(timer)
  })

  async function check(value: string) {
    if (value.length < 6 || busy) return
    const id = memberId
    busy = true
    const result = await auth.verifyCode(id, value)
    busy = false
    if (!result.ok) {
      error = result.error
      code = ""
      return
    }
    store.actions.signIn(id)
    router.navigate("/")
  }

  function submit(event: SubmitEvent) {
    event.preventDefault()
    void check(code)
  }

  function resend() {
    resendIn = 30
    toaster.success("A new code is on its way", { description: `By text to the phone ending ${memberId === "m1" ? "48" : "12"}` })
  }
</script>

{#if !member}
  <AuthFrame title="This sign-in has expired" description="Start again with your email and password.">
    <AuthLink to="/sign-in" variant="primary" size="lg">Back to sign in</AuthLink>
  </AuthFrame>
{:else}
  <AuthFrame title="Enter your code" description={`Open your authenticator app and enter the six-digit code for ${member.email}.`}>
    {#snippet footer()}
      <AuthLink to="/sign-in">
        <ArrowLeft size={14} strokeWidth={1.75} aria-hidden="true" class="rtl:-scale-x-100" /> Use a different account
      </AuthLink>
    {/snippet}
    <form novalidate class="flex flex-col gap-4" onsubmit={submit}>
      <LabelledField label="Code" {error}>
        <OTPInput maxLength={6} value={code} autofocus data-page-autofocus onValueChange={(value) => { code = value; error = null }} onValueCommit={(value) => void check(value)} aria-label="Six-digit code">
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
      <Button variant="primary" size="lg" type="submit" disabled={busy || code.length < 6} class="w-full">
        {busy ? "Checking…" : "Verify"}
      </Button>
    </form>
    <div class="flex items-center justify-between gap-3 text-[12px] text-muted-foreground">
      <span>Sample code: <span class="font-medium text-foreground">{DEMO_CODE}</span></span>
      <Button size="sm" variant="ghost" disabled={resendIn > 0} onclick={resend}>
        {resendIn > 0 ? `Send by text in ${resendIn}s` : "Send by text instead"}
      </Button>
    </div>
  </AuthFrame>
{/if}
