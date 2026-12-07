<script lang="ts" module>
  import type { Component } from "svelte"

  import ApiKeysSettings from "./settings-api-keys.svelte"
  import AppearanceSettings from "./settings-appearance.svelte"
  import BillingSettings from "./settings-billing.svelte"
  import ConnectionsSettings from "./settings-connections.svelte"
  import DataExportSettings from "./settings-data-export.svelte"
  import NotificationSettings from "./settings-notifications.svelte"
  import ProfileSettings from "./settings-profile.svelte"
  import SecuritySettings from "./settings-security.svelte"
  import TeamSettings from "./settings-team.svelte"

  const sections: readonly { id: string; label: string; description: string; Component: Component }[] = [
    { id: "profile", label: "Profile", description: "Your photo and contact details.", Component: ProfileSettings },
    { id: "security", label: "Security", description: "Password, two-step sign-in and active sessions.", Component: SecuritySettings },
    { id: "billing", label: "Billing & plans", description: "Your plan, payment methods and billing history.", Component: BillingSettings },
    { id: "notifications", label: "Notifications", description: "Choose which updates you receive and where they go.", Component: NotificationSettings },
    { id: "connections", label: "Connections", description: "Connect Larkspur with the tools your team uses.", Component: ConnectionsSettings },
    { id: "api-keys", label: "API keys", description: "Manage access for scripts and integrations.", Component: ApiKeysSettings },
    { id: "appearance", label: "Appearance", description: "Theme, layout, language and motion.", Component: AppearanceSettings },
    { id: "team", label: "Team & members", description: "Invite teammates and manage workspace access.", Component: TeamSettings },
    { id: "data-export", label: "Data export", description: "Download a copy of your workspace records.", Component: DataExportSettings },
  ]
</script>

<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { cn } from "$lib/utils"

  import { useT, type Message } from "./i18n"
  import { PageHeader, pageStack } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"

  let { section }: { section: string } = $props()
  const router = useRouter()
  const t = useT()
  let current = $derived(sections.find((item) => item.id === section) ?? sections[0])
  let currentTab = $state<HTMLAnchorElement | null>(null)
  $effect(() => {
    const link = currentTab
    const strip = link?.closest("nav")
    if (!link?.offsetWidth || !strip) return
    const item = link.getBoundingClientRect()
    const bounds = strip.getBoundingClientRect()
    const before = item.left - bounds.left
    const after = item.right - bounds.right
    if (before < 0 || after > 0) strip.scrollBy({ left: before < 0 ? before : after })
  })
  let View = $derived(current.Component)
</script>

<div class={pageStack}>
  <PageHeader title={t("Settings")} description={t(current.description as Message)} />
  <nav aria-label={t("Settings sections")} class="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
    {#each sections.filter(({ id }) => router.canOpen(`/settings/${id}`)) as item (item.id)}
      {@const active = item === current}
      {@const link = linkProps(router, `/settings/${item.id}`)}
      <Button variant="ghost" aria-current={active ? "page" : undefined} class={cn("shrink-0", active && "bg-accent text-accent-foreground")} onclick={link.onclick}>
        {#snippet render({ props, children, state })}
          {#if active}
            <a bind:this={currentTab} {...props} href={link.href}>{@render children?.(state)}</a>
          {:else}
            <a {...props} href={link.href}>{@render children?.(state)}</a>
          {/if}
        {/snippet}
        {t(item.label as Message)}
      </Button>
    {/each}
  </nav>
  <div class="flex min-w-0 flex-col gap-[var(--fd-gap,1rem)]">
    {#key current.id}
      <View />
    {/key}
  </div>
</div>
