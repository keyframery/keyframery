<script lang="ts">
  import { Keyboard, LockKeyhole, LogOut, Shield, SlidersHorizontal } from "@lucide/svelte"

  import { MenuContent, MenuGroup, MenuItem, MenuItemIcon, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger } from "$lib/components/keyframery/menu"

  import { translate, useLanguage, useT } from "./i18n"
  import { icon, PersonAvatar } from "./kit"
  import { accountLinks } from "./routes"
  import { linkProps, useRouter } from "./router.svelte"
  import { useShellState } from "./shell-state.svelte"
  import { effectiveRole, me, useStore } from "./store.svelte"

  let { align }: { align: "start" | "end" } = $props()
  const store = useStore()
  const router = useRouter()
  const { setOpen } = useShellState()
  const t = useT()
  const language = useLanguage()
  let person = $derived(me(store.state))
  let links = $derived(accountLinks.filter((link) => router.canOpen(link.to)))
  let role = $derived(effectiveRole(store.state))
  let roleName = $derived(role ? translate(language(), role.name) : undefined)

  function lock() {
    store.actions.lockSession()
    const next = router.path + (router.query.size ? `?${router.query}` : "")
    router.navigate(`/lock-screen?next=${encodeURIComponent(next)}`)
  }
</script>

<MenuContent {align} class="w-64">
  <div class="flex items-center gap-2.5 px-2 pt-1.5 pb-2">
    <PersonAvatar person={person ?? undefined} size="md" />
    <div class="flex min-w-0 flex-col gap-1">
      <span class="truncate text-[13px] leading-none font-semibold">{person?.name}</span>
      <span class="truncate text-[12px] leading-none text-muted-foreground" dir="ltr">{person?.email}</span>
    </div>
  </div>
  <MenuSeparator />
  <MenuGroup>
    {#each links as item (item.to)}
      {@const link = linkProps(router, item.to)}
      {@const Glyph = item.icon}
      <MenuItem>
        {#snippet render({ props, children, state })}
          <a {...props} href={link.href} onclick={link.onclick}>{@render children?.(state)}</a>
        {/snippet}
        {#if Glyph}<MenuItemIcon><Glyph {...icon} /></MenuItemIcon>{/if}
        {t(item.label)}
      </MenuItem>
    {/each}
    <MenuItem onSelect={() => setOpen("appearance", true)}>
      <MenuItemIcon><SlidersHorizontal {...icon} /></MenuItemIcon>
      {t("Appearance")}
    </MenuItem>
    <MenuItem onSelect={() => setOpen("shortcuts", true)} shortcut="shift+?">
      <MenuItemIcon><Keyboard {...icon} /></MenuItemIcon>
      {t("Keyboard shortcuts")}
    </MenuItem>
    {#if person?.role === "owner"}
      <MenuSub>
        <MenuSubTrigger>
          <Shield {...icon} />
          {t("View as")}
          {#if store.state.viewAs}<span class="ms-auto text-xs text-muted-foreground">{roleName}</span>{/if}
        </MenuSubTrigger>
        <MenuSubContent class="w-44">
          <MenuRadioGroup value={store.state.viewAs ?? "current"} onValueChange={(id) => typeof id === "string" && store.actions.setViewAs(id === "current" ? null : id)}>
            <MenuRadioItem value="current" label={t("Your role")}>{t("Your role")}</MenuRadioItem>
            {#each store.state.roles.filter(({ id }) => id !== person.role) as entry (entry.id)}
              <MenuRadioItem value={entry.id} label={translate(language(), entry.name)}>{translate(language(), entry.name)}</MenuRadioItem>
            {/each}
          </MenuRadioGroup>
        </MenuSubContent>
      </MenuSub>
    {/if}
  </MenuGroup>
  <MenuSeparator />
  <MenuItem data-agent-confirm={`Locks the screen for ${person?.name ?? "the current account"}`} onSelect={lock}>
    <MenuItemIcon><LockKeyhole {...icon} /></MenuItemIcon>
    {t("Lock screen")}
  </MenuItem>
  <MenuItem destructive onSelect={() => setOpen("signOut", true)}>
    <MenuItemIcon><LogOut {...icon} class="rtl:-scale-x-100" /></MenuItemIcon>
    {t("Sign out")}
  </MenuItem>
</MenuContent>
