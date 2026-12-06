<script lang="ts">
  import { Monitor, Moon, Sun } from "@lucide/svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "$lib/components/keyframery/menu"
  import { cn } from "$lib/utils"

  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { type Appearance, useStore } from "./store.svelte"

  const store = useStore()
  const t = useT()
  let theme = $derived(store.state.appearance.theme)
  let Glyph = $derived(theme === "dark" ? Moon : theme === "light" ? Sun : Monitor)
</script>

<Menu>
  <MenuTrigger aria-label={`${t("Theme")}: ${t(theme === "dark" ? "Dark" : theme === "light" ? "Light" : "System")}`}>
    {#snippet render({ props })}
      <Button {...props} variant="ghost" size="icon" class={cn("hidden sm:inline-flex", typeof props.class === "string" && props.class)}>
        <Glyph {...icon} />
      </Button>
    {/snippet}
  </MenuTrigger>
  <MenuContent align="end" class="w-40">
    <MenuRadioGroup value={theme} onValueChange={(value) => store.actions.setAppearance({ theme: value as Appearance["theme"] })}>
      <MenuRadioItem value="light" label={t("Light")}>
        <Sun {...icon} class="text-muted-foreground" />
        {t("Light")}
      </MenuRadioItem>
      <MenuRadioItem value="dark" label={t("Dark")}>
        <Moon {...icon} class="text-muted-foreground" />
        {t("Dark")}
      </MenuRadioItem>
      <MenuRadioItem value="system" label={t("System")}>
        <Monitor {...icon} class="text-muted-foreground" />
        {t("System")}
      </MenuRadioItem>
    </MenuRadioGroup>
  </MenuContent>
</Menu>
