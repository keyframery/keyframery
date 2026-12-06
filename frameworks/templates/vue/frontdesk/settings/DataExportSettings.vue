<script setup lang="ts">
import { Download } from "@lucide/vue"
import { computed } from "vue"

import { Button } from "@/components/keyframery/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import { useT } from "../i18n"
import { icon } from "../kit"
import { can, toaster, useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { state } = useStore()
const t = useT()
const include = computed(() => ({
  settings: can(state, "settings:read"),
  team: can(state, "team:read"),
  crm: can(state, "crm:read"),
  projects: can(state, "projects:read"),
  tasks: can(state, "tasks:read"),
  billing: can(state, "billing:read"),
}))
const permitted = computed(() => can(state, "export:read") && Object.values(include.value).some(Boolean))
function exportData() {
  if (!permitted.value) return
  const { settings, team, roles, companies, contacts, deals, leads, activities, projects, boards, tasks, plans, subscriptions, invoices } = state
  const allowed = include.value
  const data = {
    ...(allowed.settings ? { workspace: settings } : {}),
    ...(allowed.team ? { team: team.map(({ avatar: _avatar, ...member }) => member), roles } : {}),
    ...(allowed.crm ? { crm: { companies, contacts, deals, leads, activities } } : {}),
    ...(allowed.projects ? { projects } : {}),
    ...(allowed.tasks ? { boards, tasks } : {}),
    ...(allowed.billing ? { billing: { plans, subscriptions, invoices } } : {}),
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

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Workspace data") }}</CardTitle>
      <CardDescription>{{ t("Download workspace records available to your role as JSON.") }}</CardDescription>
      <CardAction>
        <Button variant="primary" :disabled="!permitted" data-agent-confirm="Exports Larkspur workspace data" @click="exportData">
          <Download v-bind="icon" />
          {{ t("Export JSON") }}
        </Button>
      </CardAction>
    </CardHeader>
    <CardContent v-if="!permitted" class="text-muted-foreground">{{ t("Your role cannot export workspace data.") }}</CardContent>
  </Card>
</template>
