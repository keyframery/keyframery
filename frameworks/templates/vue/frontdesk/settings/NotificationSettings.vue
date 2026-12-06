<script setup lang="ts">
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/keyframery/card"
import { Switch } from "@/components/keyframery/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/keyframery/table"

import type { NotificationEvent } from "../data"
import { useT } from "../i18n"
import { useStore } from "../store"

defineOptions({ inheritAttrs: false })
const { state, actions } = useStore()
const t = useT()
const notificationRows = [
  { id: "activity", title: "Workspace activity", description: "Assignments, mentions and replies." },
  { id: "billing", title: "Billing activity", description: "Invoices, payments and plan changes." },
  { id: "product", title: "Product updates", description: "Release notes and maintenance notices." },
  { id: "weekly", title: "Weekly digest", description: "A summary of workspace activity." },
] as const satisfies ReadonlyArray<{ id: NotificationEvent; title: string; description: string }>
const channels = [["inApp", "In app"], ["email", "Email"]] as const
</script>

<template>
  <Card class="gap-3">
    <CardHeader>
      <CardTitle>{{ t("Notification preferences") }}</CardTitle>
      <CardDescription>{{ t("Changes save as you make them.") }}</CardDescription>
    </CardHeader>
    <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
      <Table :aria-label="t('Notification preferences')" class="w-full whitespace-normal">
        <TableHeader>
          <TableRow>
            <TableHead class="text-start">{{ t("Event") }}</TableHead>
            <TableHead v-for="[id, label] in channels" :key="id" class="w-16 px-1 text-center sm:w-28">{{ t(label) }}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="{ id, title, description } in notificationRows" :key="id">
            <TableCell class="py-3 whitespace-normal">
              <span class="block font-medium">{{ t(title) }}</span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{{ t(description) }}</span>
            </TableCell>
            <TableCell v-for="[channel, label] in channels" :key="channel" class="px-1 text-center">
              <Switch
                :aria-label="`${t(title)} · ${t(label)}`"
                :checked="state.account.notifications[id][channel]"
                :data-agent-confirm="`Changes ${label.toLowerCase()} notifications for ${title.toLowerCase()}`"
                @checked-change="(checked: boolean) => actions.setNotificationPreference(id, channel, checked)"
              />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>
</template>
