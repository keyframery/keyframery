<script lang="ts">
  import { ChevronsUpDown } from "@lucide/svelte"

  import { Menu, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SidebarLabel, SidebarMenuButton } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import AccountMenuContent from "./account-menu-content.svelte"
  import { useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import { me, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let person = $derived(me(store.state))
</script>

{#if person}
  <Menu>
    <MenuTrigger aria-label={`${t("Account")} · ${person.name}`}>
      {#snippet render({ props })}
        <SidebarMenuButton {...props} class={cn("h-12 gap-2.5 px-2 data-open:bg-foreground/[0.05] group-data-collapsed/sidebar:px-1", typeof props.class === "string" && props.class)}>
          <PersonAvatar {person} size="md" />
          <SidebarLabel class="flex min-w-0 flex-col gap-1 text-start">
            <span class="truncate text-[13px] leading-none font-medium">{person.name}</span>
            <span class="truncate text-[11.5px] leading-none font-normal opacity-75" dir="ltr">{person.email}</span>
          </SidebarLabel>
          <ChevronsUpDown {...icon} class="ms-auto shrink-0 opacity-75 group-data-collapsed/sidebar:opacity-0" />
        </SidebarMenuButton>
      {/snippet}
    </MenuTrigger>
    <AccountMenuContent align="start" />
  </Menu>
{/if}
