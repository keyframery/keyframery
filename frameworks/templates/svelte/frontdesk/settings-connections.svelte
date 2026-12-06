<script lang="ts">
  import { CalendarDays, CreditCard, MessagesSquare, Plug } from "@lucide/svelte"

  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import type { Integration } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import ConnectDialog from "./settings-connect-dialog.svelte"
  import { RemovalDialog } from "./settings-kit"
  import { can, useStore } from "./store.svelte"

  function integrationIcon(id: string) {
    if (/calendar|outlook/i.test(id)) return CalendarDays
    if (/slack|teams/i.test(id)) return MessagesSquare
    if (/stripe|payment/i.test(id)) return CreditCard
    return Plug
  }

  const store = useStore()
  const t = useT()
  let writable = $derived(can(store.state, "settings:write"))
  let connecting = $state<Integration | null>(null)
  let disconnecting = $state<Integration | null>(null)
</script>

<Card>
  <CardHeader>
    <CardTitle>{t("Connected apps")}</CardTitle>
    <CardDescription>{t("Manage the apps linked to this workspace.")}</CardDescription>
  </CardHeader>
  <CardContent>
    <ul class="divide-y divide-border">
      {#each store.state.integrations as item (item.id)}
        {@const Glyph = integrationIcon(item.id)}
        <li class="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><Glyph {...icon} /></span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 font-medium">
                {item.name}
                {#if item.connected}<Badge variant="success">{t("Connected")}</Badge>{/if}
              </div>
              <p class="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
              {#if item.connected && item.account}<bdi class="mt-1 block break-all text-xs text-muted-foreground">{item.account}</bdi>{/if}
            </div>
          </div>
          <Button size="sm" variant={item.connected ? "ghost" : "default"} disabled={!writable} onclick={() => item.connected ? (disconnecting = item) : (connecting = item)}>
            {item.connected ? t("Disconnect") : t("Connect")}
          </Button>
        </li>
      {/each}
    </ul>
  </CardContent>
</Card>
{#if connecting && writable}<ConnectDialog integration={connecting} onClose={() => (connecting = null)} />{/if}
<RemovalDialog
  removal={disconnecting && writable ? {
    title: t("Disconnect {name}?").replace("{name}", disconnecting.name),
    description: t("This app will no longer sync with Larkspur."),
    label: t("Disconnect"), confirm: `Removes the connection to ${disconnecting.name}`,
    run: () => { if (disconnecting) store.actions.setIntegration(disconnecting.id, false) },
  } : null}
  onClose={() => (disconnecting = null)}
/>
