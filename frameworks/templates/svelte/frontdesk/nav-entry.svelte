<script lang="ts">
  import { Button as ButtonPart } from "@ui-sdk/svelte/button"

  import { SidebarLabel, SidebarMenuBadge, SidebarMenuButton, SidebarMenuItem, useSidebar } from "$lib/components/keyframery/sidebar"

  import { count as formatCount } from "./format"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import type { NavLink } from "./routes"
  import { linkProps, useRouter } from "./router.svelte"
  import { badgeLabel, isActive } from "./shell-nav"
  import { useStore } from "./store.svelte"

  let { item }: { item: NavLink } = $props()
  const store = useStore()
  const router = useRouter()
  const sidebar = useSidebar()
  const t = useT()
  let count = $derived(item.badge?.(store.state) ?? 0)
  let badge = $derived(formatCount(count, store.state.appearance.language))
  let active = $derived(isActive(router.path, item.to))
  let link = $derived(linkProps(router, item.to, () => { if (sidebar.isMobile) sidebar.setOpenMobile(false) }))
  let Glyph = $derived(item.icon)
</script>

<SidebarMenuItem>
  <!-- As in React (render={<ButtonPart render={<a />} />}): the link is UI SDK's Button part, so the agent bridge
       sees each page as a button it can press, and it carries the Button part's data-slot. -->
  <SidebarMenuButton isActive={active} aria-current={active ? "page" : undefined} class="text-start" onclick={link.onclick}>
    {#snippet render({ props, children, state })}
      <ButtonPart {...props}>
        {#snippet render({ props: part, children: face, state: pressed })}
          <a {...part} href={link.href}>{@render face?.(pressed)}</a>
        {/snippet}
        {@render children?.(state)}
      </ButtonPart>
    {/snippet}
    {#if Glyph}<Glyph {...icon} />{/if}
    <SidebarLabel>{t(item.label)}</SidebarLabel>
    {#if count > 0}<SidebarMenuBadge role="img" aria-label={badgeLabel(store.state, item, badge)} text={badge} />{/if}
  </SidebarMenuButton>
</SidebarMenuItem>
