<script lang="ts">
  import { CalendarDays } from "@lucide/svelte"
  import { Badge } from "$lib/components/keyframery/badge"
  import { Button } from "$lib/components/keyframery/button"
  import type { Integration } from "./data"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { calendarIntegrations } from "./onboarding-kit"
  import { me, useStore } from "./store.svelte"
  import { useDataText } from "./team-kit"
  import { fill } from "./team-strings"

  const store = useStore()
  const t = useT()
  const dt = useDataText()
  let account = $derived(me(store.state)?.email ?? store.state.settings.email)
  let calendars = $derived(calendarIntegrations.map((id) => store.state.integrations.find((row) => row.id === id))
    .filter((row): row is Integration => !!row))
</script>

<ul class="grid gap-3 sm:grid-cols-2">
  {#each calendars as integration (integration.id)}
    <li class="flex min-w-0 flex-col gap-3 rounded-[12px] p-4 shadow-[inset_0_0_0_1px_var(--border)]">
      <div class="flex items-start gap-3">
        <span aria-hidden="true" class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CalendarDays {...icon} /></span>
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="flex items-center gap-2 text-[14px] font-semibold">{integration.name}{#if integration.connected}<Badge variant="success">{t("Connected")}</Badge>{/if}</span>
          <span class="text-[12px] text-muted-foreground">{#if integration.connected}<bdi>{integration.account}</bdi>{:else}{dt(integration.description)}{/if}</span>
        </div>
      </div>
      <Button type="button" variant={integration.connected ? "ghost" : "default"} class="self-start"
        data-agent-confirm={integration.connected ? `Disconnects ${integration.name}` : undefined}
        onclick={() => store.actions.setIntegration(integration.id, !integration.connected, integration.connected ? undefined : account)}>
        {integration.connected ? t("Disconnect") : fill(t("Connect {name}"), { name: integration.name })}
      </Button>
    </li>
  {/each}
</ul>
