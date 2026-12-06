<script lang="ts">
  import { ChevronDown } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { SidebarMenuButton } from "$lib/components/keyframery/sidebar"
  import { cn } from "$lib/utils"

  import { count as formatCount } from "./format"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import type { NavGroup } from "./routes"
  import { linkProps, useRouter } from "./router.svelte"
  import { badgeLabel, isActive } from "./shell-nav"
  import { useStore } from "./store.svelte"

  let { group, rail = false }: { group: NavGroup; rail?: boolean } = $props()
  const store = useStore()
  const router = useRouter()
  const t = useT()
  let active = $derived(group.items.some((item) => isActive(router.path, item.to)))
  let Glyph = $derived(group.icon)
</script>

<Menu>
  <MenuTrigger aria-label={t(group.label)}>
    {#snippet render({ props })}
      {#if rail}
        <SidebarMenuButton {...props} isActive={active}><Glyph {...icon} /></SidebarMenuButton>
      {:else}
        <Button {...props} variant="ghost" size="sm" class={cn("shrink-0", active && "bg-foreground/[0.06]", typeof props.class === "string" && props.class)}>
          {t(group.label)} <ChevronDown {...icon} class="size-3 opacity-65" />
        </Button>
      {/if}
    {/snippet}
  </MenuTrigger>
  <MenuContent align="start" side={rail ? (store.state.appearance.dir === "rtl" ? "left" : "right") : "bottom"} class="w-52 max-h-[min(65svh,440px)] overflow-y-auto">
    <MenuGroup>
      {#if rail}<MenuGroupLabel>{t(group.label)}</MenuGroupLabel>{/if}
      {#each group.items as item (item.to)}
        {@const count = item.badge?.(store.state) ?? 0}
        {@const badge = formatCount(count, store.state.appearance.language)}
        {@const link = linkProps(router, item.to)}
        {@const ItemGlyph = item.icon}
        <MenuItem>
          {#snippet render({ props, children, state })}
            <a {...props} href={link.href} onclick={link.onclick} aria-current={isActive(router.path, item.to) ? "page" : undefined}>{@render children?.(state)}</a>
          {/snippet}
          {#if ItemGlyph}<ItemGlyph {...icon} />{/if}
          {t(item.label)}
          {#if count > 0}<span role="img" aria-label={badgeLabel(store.state, item, badge)} class="ms-auto text-xs text-muted-foreground tabular-nums">{badge}</span>{/if}
        </MenuItem>
      {/each}
    </MenuGroup>
  </MenuContent>
</Menu>
