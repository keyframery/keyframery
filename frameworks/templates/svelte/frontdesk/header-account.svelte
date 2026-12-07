<script lang="ts">
  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import AccountMenuContent from "./account-menu-content.svelte"
  import { useT } from "./i18n"
  import { PersonAvatar } from "./kit"
  import { me, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let person = $derived(me(store.state))
</script>

{#if person}
  <Menu>
    <MenuTrigger aria-label={`${t("Account")} · ${person.name}`}>
      {#snippet render({ props })}
        <Button {...props} variant="ghost" size="icon" class={cn("rounded-full p-0 shadow-none dark:shadow-none", typeof props.class === "string" && props.class)}>
          <PersonAvatar {person} size="md" />
        </Button>
      {/snippet}
    </MenuTrigger>
    <AccountMenuContent align="end" />
  </Menu>
{/if}
