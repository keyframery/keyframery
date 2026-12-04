<script lang="ts">
  /* A mobile section row and the same six settings sections as the sidebar. */
  import { Button } from "$lib/components/keyframery/button"
  import { Card, CardContent } from "$lib/components/keyframery/card"
  import { cn } from "$lib/utils"

  import { AppearanceSections } from "./appearance"
  import { pageStack, PageHeader } from "./kit"
  import { linkProps, useRouter } from "./router.svelte"
  import { SETTINGS_SECTIONS } from "./settings"
  import Account from "./settings-account.svelte"
  import Billing from "./settings-billing.svelte"
  import Notices from "./settings-notifications.svelte"
  import StoreDetails from "./settings-store-details.svelte"
  import Team from "./settings-team.svelte"

  let { section }: { section: string } = $props()
  const router = useRouter()
  const current = $derived(SETTINGS_SECTIONS.find((s) => s.to === `/settings${section ? `/${section}` : ""}`) ?? SETTINGS_SECTIONS[0])
</script>

<div class={pageStack}>
  <PageHeader title="Settings" description={current.hint} />
  <div class="flex flex-col gap-[var(--br-section)]">
    <nav aria-label="Settings sections" class="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:hidden">
      {#each SETTINGS_SECTIONS as section (section.to)}
        {@const active = section === current}
        {@const link = linkProps(router, section.to)}
        <Button variant="ghost" aria-current={active ? "page" : undefined}
          class={cn("shrink-0 justify-start", active && "bg-accent text-accent-foreground")}
          onclick={link.onclick}>
          {section.label}
          {#snippet render({ props, state, children })}
            <a {...props} href={link.href}>{@render children?.(state)}</a>
          {/snippet}
        </Button>
      {/each}
    </nav>
    <div class="flex min-w-0 flex-col gap-[var(--br-gap)]">
      {#if current.to === "/settings"}
        <StoreDetails />
      {:else if current.to === "/settings/account"}
        <Account />
      {:else if current.to === "/settings/appearance"}
        <div class="grid gap-[var(--br-gap)] xl:grid-cols-2 xl:items-start">
          <Card><CardContent><AppearanceSections group="look" class="[&>*:first-child]:pt-0 [&>*:last-child]:pb-0" /></CardContent></Card>
          <Card><CardContent><AppearanceSections group="motion" class="[&>*:first-child]:pt-0 [&>*:last-child]:pb-0" /></CardContent></Card>
        </div>
      {:else if current.to === "/settings/notifications"}
        <Notices />
      {:else if current.to === "/settings/team"}
        <Team />
      {:else if current.to === "/settings/billing"}
        <Billing />
      {/if}
    </div>
  </div>
</div>
