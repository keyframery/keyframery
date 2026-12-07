<script lang="ts">
  import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "$lib/components/keyframery/card"
  import { Switch } from "$lib/components/keyframery/switch"
  import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "$lib/components/keyframery/table"

  import type { NotificationEvent } from "./data"
  import { useT, type Message } from "./i18n"
  import { useStore } from "./store.svelte"

  const notificationRows = [
    { id: "activity", title: "Workspace activity", description: "Assignments, mentions and replies." },
    { id: "billing", title: "Billing activity", description: "Invoices, payments and plan changes." },
    { id: "product", title: "Product updates", description: "Release notes and maintenance notices." },
    { id: "weekly", title: "Weekly digest", description: "A summary of workspace activity." },
  ] as const satisfies ReadonlyArray<{ id: NotificationEvent; title: Message; description: Message }>
  const channels = [["inApp", "In app"], ["email", "Email"]] as const

  const store = useStore()
  const t = useT()
</script>

<Card class="gap-3">
  <CardHeader>
    <CardTitle>{t("Notification preferences")}</CardTitle>
    <CardDescription>{t("Changes save as you make them.")}</CardDescription>
  </CardHeader>
  <CardContent class="px-[calc(var(--card-padding,1.25rem)-0.75rem)]">
    <Table aria-label={t("Notification preferences")} class="w-full whitespace-normal">
      <TableHeader>
        <TableRow>
          <TableHead class="text-start">{t("Event")}</TableHead>
          {#each channels as [id, label] (id)}<TableHead class="w-16 px-1 text-center sm:w-28">{t(label)}</TableHead>{/each}
        </TableRow>
      </TableHeader>
      <TableBody>
        {#each notificationRows as { id, title, description } (id)}
          <TableRow>
            <TableCell class="py-3 whitespace-normal">
              <span class="block font-medium">{t(title)}</span>
              <span class="mt-0.5 block text-xs text-muted-foreground">{t(description)}</span>
            </TableCell>
            {#each channels as [channel, label] (channel)}
              <TableCell class="px-1 text-center">
                <Switch
                  aria-label={`${t(title)} · ${t(label)}`}
                  checked={store.state.account.notifications[id][channel]}
                  data-agent-confirm={`Changes ${label.toLowerCase()} notifications for ${title.toLowerCase()}`}
                  onCheckedChange={(checked) => store.actions.setNotificationPreference(id, channel, checked === true)}
                />
              </TableCell>
            {/each}
          </TableRow>
        {/each}
      </TableBody>
    </Table>
  </CardContent>
</Card>
