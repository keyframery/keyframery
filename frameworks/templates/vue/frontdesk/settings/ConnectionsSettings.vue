<script setup lang="ts">
import { CalendarDays, CreditCard, MessagesSquare, Plug } from "@lucide/vue"
import { computed, ref } from "vue"

import { Badge } from "@/components/keyframery/badge"
import { Button } from "@/components/keyframery/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"

import type { Integration } from "../data"
import { useT } from "../i18n"
import { icon } from "../kit"
import { RemovalDialog } from "../settings-kit"
import { can, useStore } from "../store"
import ConnectDialog from "./ConnectDialog.vue"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const writable = computed(() => can(state, "settings:write"))
const connecting = ref<Integration | null>(null)
const disconnecting = ref<Integration | null>(null)

function integrationIcon(id: string) {
  if (/calendar|outlook/i.test(id)) return CalendarDays
  if (/slack|teams/i.test(id)) return MessagesSquare
  if (/stripe|payment/i.test(id)) return CreditCard
  return Plug
}
const removal = computed(() => disconnecting.value && writable.value ? {
  title: t("Disconnect {name}?").replace("{name}", disconnecting.value.name),
  description: t("This app will no longer sync with Larkspur."),
  label: t("Disconnect"), confirm: `Removes the connection to ${disconnecting.value.name}`,
  run: () => actions.setIntegration(disconnecting.value!.id, false),
} : null)
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>{{ t("Connected apps") }}</CardTitle>
      <CardDescription>{{ t("Manage the apps linked to this workspace.") }}</CardDescription>
    </CardHeader>
    <CardContent>
      <ul class="divide-y divide-border">
        <li v-for="item in state.integrations" :key="item.id" class="flex flex-wrap items-center justify-between gap-x-5 gap-y-3 py-3.5 first:pt-0 last:pb-0">
          <div class="flex min-w-0 items-start gap-3">
            <span class="grid size-9 shrink-0 place-items-center rounded-[9px] bg-muted"><component :is="integrationIcon(item.id)" v-bind="icon" /></span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5 font-medium">
                {{ item.name }}
                <Badge v-if="item.connected" variant="success">{{ t("Connected") }}</Badge>
              </div>
              <p class="mt-0.5 text-xs text-muted-foreground">{{ item.description }}</p>
              <bdi v-if="item.connected && item.account" class="mt-1 block break-all text-xs text-muted-foreground">{{ item.account }}</bdi>
            </div>
          </div>
          <Button size="sm" :variant="item.connected ? 'ghost' : 'default'" :disabled="!writable" @click="item.connected ? (disconnecting = item) : (connecting = item)">
            {{ item.connected ? t("Disconnect") : t("Connect") }}
          </Button>
        </li>
      </ul>
    </CardContent>
  </Card>
  <ConnectDialog v-if="connecting && writable" :integration="connecting" @close="connecting = null" />
  <RemovalDialog :removal="removal" @close="disconnecting = null" />
</template>
