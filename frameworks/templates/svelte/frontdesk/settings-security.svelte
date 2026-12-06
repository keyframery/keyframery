<script lang="ts">
  import { Laptop, ShieldCheck, Smartphone } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import type { AccountSession } from "./data"
  import { date, time } from "./format"
  import { translate, useT } from "./i18n"
  import { icon } from "./kit"
  import { RemovalDialog } from "./settings-kit"
  import DisableTwoStepDialog from "./settings-two-step-off.svelte"
  import PasswordForm from "./settings-password.svelte"
  import TwoStepDialog from "./settings-two-step.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { me, useStore } from "./store.svelte"

  const store = useStore()
  const { setOpen } = useShellState()
  const t = useT()
  let person = $derived(me(store.state))
  let language = $derived(store.state.appearance.language)
  let setup = $state(false)
  let disable = $state(false)
  let session = $state<AccountSession | null>(null)
  let account = $derived(store.state.account)
</script>

{#if person}
  {#key person.id}<PasswordForm {person} />{/key}
{/if}
<Card>
  <CardHeader>
    <CardTitle>{t("Two-step sign-in")}</CardTitle>
    <CardDescription>{t("Use a code from your authenticator app after your password.")}</CardDescription>
  </CardHeader>
  <CardContent>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <span class="inline-flex items-center gap-2.5">
        <ShieldCheck {...icon} class="text-muted-foreground" />
        <Badge variant={account.twoStep ? "success" : "outline"}>{account.twoStep ? t("Enabled") : t("Disabled")}</Badge>
      </span>
      <Button onclick={() => account.twoStep ? (disable = true) : (setup = true)}>
        {account.twoStep ? t("Turn off") : t("Set up")}
      </Button>
    </div>
  </CardContent>
</Card>
<Card>
  <CardHeader>
    <CardTitle>{t("Active sessions")}</CardTitle>
    <CardDescription>{t("Devices signed in to your account.")}</CardDescription>
  </CardHeader>
  <CardContent>
    <ul class="divide-y divide-border">
      {#each account.sessions as item (item.id)}
        {@const Device = /phone|mobile|android/i.test(item.device) ? Smartphone : Laptop}
        <li class="flex items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><Device {...icon} /></span>
            <div class="min-w-0">
              <span class="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
                {item.device}
                {#if item.current}<Badge variant="outline">{t("This device")}</Badge>{/if}
              </span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{item.browser} · {item.location}</span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{date(item.lastActive, language)} · {time(item.lastActive, language)}</span>
            </div>
          </div>
          <Button size="sm" aria-label={`${t("Sign out")} · ${item.device}`} onclick={() => item.current ? setOpen("signOut", true) : (session = item)}>{t("Sign out")}</Button>
        </li>
      {/each}
    </ul>
  </CardContent>
</Card>
<Card>
  <CardHeader>
    <CardTitle>{t("Security log")}</CardTitle>
    <CardDescription>{t("Recent sign-ins and changes to your account.")}</CardDescription>
  </CardHeader>
  <CardContent>
    {#if account.securityLog.length}
      <ul class="divide-y divide-border">
        {#each account.securityLog as item (item.id)}
          <li class="flex flex-wrap items-start justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
            <div class="min-w-0">
              <div class="font-medium">{translate(language, item.title)}</div>
              <div class="mt-0.5 text-xs text-muted-foreground">{translate(language, item.detail)}</div>
            </div>
            <span class="text-xs text-muted-foreground tabular-nums">{date(item.at, language)} · {time(item.at, language)}</span>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="text-muted-foreground">{t("No recent security events.")}</p>
    {/if}
  </CardContent>
</Card>
{#if setup && person}<TwoStepDialog onClose={() => (setup = false)} {person} />{/if}
{#if disable && person}<DisableTwoStepDialog onClose={() => (disable = false)} {person} />{/if}
<RemovalDialog
  removal={session ? {
    title: t("Sign out this device?"), description: t("This device will need your password to sign in again."),
    label: t("Sign out"), confirm: `Signs ${person?.name ?? "the account"} out of ${session.device}`,
    run: () => { if (session) store.actions.revokeSession(session.id) },
  } : null}
  onClose={() => (session = null)}
/>
