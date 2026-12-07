<script lang="ts">
  import { LockKeyhole } from "@lucide/svelte"
  import { withSource } from "@ui-sdk/svelte/observe"

  import { Button } from "$lib/components/keyframery/button"

  import { currentAgentSource } from "./agent"
  import { authAddress, authDestination } from "./auth"
  import AuthFrame from "./auth-frame.svelte"
  import Password from "./auth-password.svelte"
  import { auth, checkPassword, DEMO_MODE, DEMO_PASSWORD } from "./auth-service"
  import { demoMember } from "./data"
  import { useT } from "./i18n"
  import { linkLook, PersonAvatar } from "./kit"
  import { useRouter } from "./router.svelte"
  import SignedOutPage from "./signed-out-page.svelte"
  import { useStore } from "./store.svelte"

  const t = useT()
  const store = useStore()
  const router = useRouter()
  let member = $derived(store.state.team.find((person) => person.id === store.state.session?.memberId))
  let password = $state("")
  let error = $state<string>()
  let busy = $state(false)

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    if (!member) return
    if (!password) {
      error = t("Enter your password.")
      return
    }
    if (busy) return
    busy = true
    const source = currentAgentSource()
    const locked = store.state.session?.locked
    const result = locked
      ? await auth.unlock(store.state, password)
      : { ok: checkPassword(store.state, member.email, password), error: "That password doesn't match this account." } as const
    busy = false
    if (!result.ok && result.error) {
      error = t(result.error)
      return
    }
    if (store.state.session?.locked) withSource(source, () => store.actions.unlockSession())
    if (router.path === "/lock-screen") {
      router.navigate(authDestination(router), { replace: true })
    }
  }
</script>

{#if !member}
  <SignedOutPage />
{:else}
  <AuthFrame layouts title={t("Unlock your session")} description={t("Enter your password to continue where you left off.")}>
    {#snippet footer()}
      <Button size="sm" variant="ghost" class={linkLook} data-agent-confirm={`Signs ${member.name} out of Larkspur`} onclick={() => {
        store.actions.signOut()
        router.navigate(authAddress(router, "/sign-in"))
      }}>{t("Use a different account")}</Button>
    {/snippet}
    <div class="flex items-center gap-3 text-[13px]">
      <PersonAvatar person={member} size="md" />
      <div class="min-w-0">
        <div class="font-medium">{member.name}</div>
        <bdi class="block truncate text-muted-foreground">{member.email}</bdi>
      </div>
    </div>
    <form novalidate onsubmit={submit} class="flex flex-col gap-4">
      <Password label={t("Password")} autocomplete="current-password" value={password} onChange={(value) => { password = value; error = undefined }} {error} autoFocusOnArrival
        hint={DEMO_MODE && member.id === demoMember.id && !store.state.passwords[member.email] ? sampleHint : undefined} />
      <Button type="submit" variant="primary" size="lg" disabled={busy} data-agent-confirm={`Unlocks the session for ${member.name}`}>
        <LockKeyhole aria-hidden="true" size={16} strokeWidth={1.75} />
        {busy ? t("Unlocking…") : t("Unlock")}
      </Button>
    </form>
  </AuthFrame>
{/if}

{#snippet sampleHint()}{t("Sample password")} · <bdi>{DEMO_PASSWORD}</bdi>{/snippet}
