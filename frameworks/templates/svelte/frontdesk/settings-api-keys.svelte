<script lang="ts">
  import { Copy, KeyRound, Plus } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Dialog, DialogBackdrop, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "$lib/components/keyframery/dialog"

  import type { ApiKey } from "./data"
  import { date } from "./format"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { copyText, RemovalDialog } from "./settings-kit"
  import NewKeyDialog, { type IssuedApiKey } from "./settings-new-key-dialog.svelte"
  import { can, toaster, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let language = $derived(store.state.appearance.language)
  let writable = $derived(can(store.state, "settings:write"))
  let creating = $state(false)
  let revoking = $state<ApiKey | null>(null)
  let issued = $state<IssuedApiKey | null>(null)
  function copy(key: IssuedApiKey) {
    return copyText(key.token, () => toaster.success(t("API key copied")), () => toaster.error(t("Clipboard unavailable")))
  }
</script>

<Card>
  <CardHeader>
    <CardTitle>{t("Workspace API keys")}</CardTitle>
    <CardDescription>{t("Give each integration only the scopes it needs.")}</CardDescription>
    <CardAction>
      <Button variant="primary" disabled={!writable} onclick={() => (creating = true)}><Plus {...icon} />{t("Create key")}</Button>
    </CardAction>
  </CardHeader>
  <CardContent>
    {#if store.state.apiKeys.length === 0}<p class="text-muted-foreground">{t("No API keys yet.")}</p>{/if}
    <ul class="divide-y divide-border">
      {#each store.state.apiKeys as key (key.id)}
        <li class="flex flex-wrap items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><KeyRound {...icon} /></span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 font-medium">
                <span class="break-all">{key.name}</span>
                <Badge variant={key.revokedAt ? "outline" : "success"}>{key.revokedAt ? t("Revoked") : t("Active")}</Badge>
              </div>
              <p class="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <code dir="ltr">{key.prefix}…</code>
                <span>{t("Created {date}").replace("{date}", date(key.createdAt, language))}</span>
                <span>{key.lastUsedAt ? t("Last used {date}").replace("{date}", date(key.lastUsedAt, language)) : t("Never used")}</span>
              </p>
              <ul aria-label={t("Scopes")} class="mt-2 flex flex-wrap gap-1">
                {#each key.scopes as scope (scope)}<li><Badge variant="outline"><code dir="ltr">{scope}</code></Badge></li>{/each}
              </ul>
            </div>
          </div>
          {#if writable && !key.revokedAt}
            <Button size="sm" variant="ghost" onclick={() => (revoking = key)}>{t("Revoke")}</Button>
          {/if}
        </li>
      {/each}
    </ul>
  </CardContent>
</Card>
{#if creating && writable}<NewKeyDialog onClose={() => (creating = false)} onCreate={(key) => { creating = false; issued = key }} />{/if}
<Dialog open={!!issued && writable} onOpenChange={(next) => { if (!next) issued = null }}>
  <DialogBackdrop />
  <DialogContent>
    <DialogHeader>
      <DialogTitle>{t("API key created")}</DialogTitle>
      <DialogDescription>{t("Copy this key now and keep it private. It will only be shown once.")}</DialogDescription>
    </DialogHeader>
    <div data-agent-hidden="" class="my-4 break-all rounded-[9px] bg-muted p-3 font-mono text-[12px]" dir="ltr">{issued?.token}</div>
    <DialogFooter>
      <Button onclick={() => { if (issued) void copy(issued) }} data-agent-confirm={`Copies the API key ${issued?.name ?? "just created"} to the clipboard`}><Copy {...icon} />{t("Copy key")}</Button>
      <DialogClose variant="primary">{t("Done")}</DialogClose>
    </DialogFooter>
  </DialogContent>
</Dialog>
<RemovalDialog
  removal={revoking && writable ? {
    title: t("Revoke {name}?").replace("{name}", revoking.name),
    description: t("Requests made with this key will stop working immediately."),
    label: t("Revoke"), confirm: `Removes API access for the key ${revoking.name}`,
    run: () => { if (revoking) store.actions.revokeApiKey(revoking.id) },
  } : null}
  onClose={() => (revoking = null)}
/>
