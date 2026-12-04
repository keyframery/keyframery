<script lang="ts">
  import { Keyboard, LogOut, SlidersHorizontal } from "@lucide/svelte"

  import { MenuContent, MenuGroup, MenuItem, MenuItemIcon, MenuSeparator } from "$lib/components/keyframery/menu"

  import { icon, PersonAvatar } from "./kit"
  import { accountLinks } from "./routes"
  import { linkProps, useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { me, useStore } from "./store.svelte"

  let { align }: { align: "start" | "end" } = $props()
  const store = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()

  let person = $derived(me(store.state))
  let links = $derived(accountLinks.filter((link) => router.exists(link.to)))
</script>

<MenuContent {align} class="w-64">
  <div class="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
    {#if person}<PersonAvatar {person} size="md" />{/if}
    <div class="flex min-w-0 flex-col gap-1">
      <span class="truncate text-[13px] leading-none font-semibold">{person?.name}</span>
      <span class="truncate text-[12px] leading-none text-muted-foreground">{person?.email}</span>
    </div>
  </div>
  <MenuSeparator />
  {#if links.length > 0}
    <MenuGroup>
      {#each links as item (item.to)}
        {@const link = linkProps(router, item.to)}
        {@const Glyph = item.icon}
        <MenuItem>
          {#snippet render({ props, children, state })}
            <a {...props} href={link.href} onclick={link.onclick}>{@render children?.(state)}</a>
          {/snippet}
          {#if Glyph}
            <MenuItemIcon><Glyph {...icon} /></MenuItemIcon>
          {/if}
          {item.label}
        </MenuItem>
      {/each}
    </MenuGroup>
    <MenuSeparator />
  {/if}
  <MenuGroup>
    <MenuItem onSelect={() => setOpen("appearance", true)}>
      <MenuItemIcon><SlidersHorizontal {...icon} /></MenuItemIcon>
      Appearance
    </MenuItem>
    <MenuItem onSelect={() => setOpen("shortcuts", true)} shortcut="shift+?">
      <MenuItemIcon><Keyboard {...icon} /></MenuItemIcon>
      Keyboard shortcuts
    </MenuItem>
  </MenuGroup>
  <MenuSeparator />
  <MenuItem destructive onSelect={() => setOpen("signOut", true)}>
    <MenuItemIcon><LogOut {...icon} class="rtl:-scale-x-100" /></MenuItemIcon>
    Sign out
  </MenuItem>
</MenuContent>
