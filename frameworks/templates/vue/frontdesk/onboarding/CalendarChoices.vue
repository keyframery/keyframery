<script setup lang="ts">
import { CalendarDays } from "@lucide/vue"
import { computed } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"

import { fill } from "../format"
import { useT } from "../i18n"
import { icon } from "../kit"
import { me, toaster, useStore } from "../store"
import { useDataText } from "../team-kit"
import { CALENDARS } from "./onboarding"

const { state, actions } = useStore()
const t = useT()
const dt = useDataText()
const options = computed(() => CALENDARS.flatMap((id) => state.integrations.filter((row) => row.id === id)))
function connect(id: string, connected: boolean) {
  try {
    actions.setIntegration(id, connected, connected ? me(state)?.email ?? state.settings.email : undefined)
  } catch (error) {
    toaster.error(error instanceof Error ? error.message : t("Something went wrong. Try again."))
  }
}
</script>

<template>
  <ul class="grid gap-3 sm:grid-cols-2">
    <li v-for="integration in options" :key="integration.id" class="flex min-w-0 flex-col gap-3 rounded-[12px] p-4 shadow-[inset_0_0_0_1px_var(--border)]">
      <div class="flex items-start gap-3">
        <span aria-hidden="true" class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><CalendarDays v-bind="icon" /></span>
        <div class="flex min-w-0 flex-1 flex-col gap-0.5">
          <span class="flex items-center gap-2 text-[14px] font-semibold">{{ integration.name }}<Badge v-if="integration.connected" variant="success">{{ t("Connected") }}</Badge></span>
          <span class="text-[12px] text-muted-foreground"><bdi v-if="integration.connected">{{ integration.account }}</bdi><template v-else>{{ dt(integration.description) }}</template></span>
        </div>
      </div>
      <Button type="button" :variant="integration.connected ? 'ghost' : 'default'" class="self-start"
        :data-agent-confirm="integration.connected ? `Disconnects ${integration.name}` : undefined" @click="connect(integration.id, !integration.connected)">
        {{ integration.connected ? t("Disconnect") : fill(t("Connect {name}"), { name: integration.name }) }}
      </Button>
    </li>
  </ul>
</template>
