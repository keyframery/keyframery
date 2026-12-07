<script lang="ts">
  import { Download } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"

  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { can, toaster, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let state = $derived(store.state)
  let includeSettings = $derived(can(state, "settings:read"))
  let includeTeam = $derived(can(state, "team:read"))
  let includeCrm = $derived(can(state, "crm:read"))
  let includeProjects = $derived(can(state, "projects:read"))
  let includeTasks = $derived(can(state, "tasks:read"))
  let includeBilling = $derived(can(state, "billing:read"))
  let permitted = $derived(can(state, "export:read") && (
    includeSettings || includeTeam || includeCrm || includeProjects || includeTasks || includeBilling
  ))

  function exportData() {
    if (!permitted) return
    const { settings, team, roles, companies, contacts, deals, leads, activities, projects, boards, tasks, plans, subscriptions, invoices } = state
    const data = {
      ...(includeSettings ? { workspace: settings } : {}),
      ...(includeTeam ? { team: team.map(({ avatar: _avatar, ...member }) => member), roles } : {}),
      ...(includeCrm ? { crm: { companies, contacts, deals, leads, activities } } : {}),
      ...(includeProjects ? { projects } : {}),
      ...(includeTasks ? { boards, tasks } : {}),
      ...(includeBilling ? { billing: { plans, subscriptions, invoices } } : {}),
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }))
    const link = document.createElement("a")
    link.href = url
    link.download = "larkspur-workspace.json"
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    toaster.success(t("Workspace export downloaded"))
  }
</script>

<Card>
  <CardHeader>
    <CardTitle>{t("Workspace data")}</CardTitle>
    <CardDescription>{t("Download workspace records available to your role as JSON.")}</CardDescription>
    <CardAction>
      <Button variant="primary" disabled={!permitted} onclick={exportData} data-agent-confirm="Exports Larkspur workspace data">
        <Download {...icon} />{t("Export JSON")}
      </Button>
    </CardAction>
  </CardHeader>
  {#if !permitted}<CardContent class="text-muted-foreground">{t("Your role cannot export workspace data.")}</CardContent>{/if}
</Card>
