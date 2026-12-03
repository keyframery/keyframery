<script lang="ts">
  import { ChevronsUpDown } from "@lucide/svelte"

  import { Menu, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SidebarLabel, SidebarMenuButton } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import AccountMenuContent from "./account-menu-content.svelte"
  import { icon, PersonAvatar } from "./kit"
  import { me, useStore } from "./store.svelte"

  const store = useStore()
  let person = $derived(me(store.state))
</script>

{#if person}
  <Menu>
    <MenuTrigger aria-label={`Account: ${person.name}`}>
      {#snippet render({ props })}
        <SidebarMenuButton {...props} class={cn("h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-1", typeof props.class === "string" && props.class)}>
          <PersonAvatar {person} size="md" />
          <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
            <span class="truncate text-[13px] leading-none font-medium text-foreground">{person.name}</span>
            <span class="truncate text-[11.5px] leading-none font-normal text-muted-foreground">{person.email}</span>
          </SidebarLabel>
          <ChevronsUpDown {...icon} class="ms-auto shrink-0 text-muted-foreground transition-opacity group-data-collapsed/sidebar:opacity-0" />
        </SidebarMenuButton>
      {/snippet}
    </MenuTrigger>
    <AccountMenuContent align="start" />
  </Menu>
{/if}
