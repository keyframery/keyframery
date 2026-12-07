<script lang="ts">
  import { RotateCcw } from "@lucide/svelte"
  import { usePreference } from "@ui-sdk/svelte/preferences"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "$lib/components/keyframery/drawer"

  import { frontdeskMotion } from "./appearance-effects.svelte"
  import AppearanceSections from "./appearance-sections.svelte"
  import { useT } from "./i18n"
  import { icon } from "./kit"
  import { useShellState } from "./shell-state.svelte"
  import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store.svelte"

  let { open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const store = useStore()
  const t = useT()
  const { replayPage } = useShellState()
  const preference = usePreference(frontdeskMotion)
  let a = $derived(store.state.appearance)
  let motion = $derived(preference.current.value)
  let changed = $derived((Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).some((k) => a[k] !== DEFAULT_APPEARANCE[k]) || motion !== "subtle")

  /* Close the drawer after changing how things move, and the page plays its arrival again in the new style. */
  let atOpen = untrack(() => ({ motion, speed: a.speed }))
  $effect(() => {
    // Only when it opens: what was set then is what a change is measured against.
    if (open) atOpen = untrack(() => ({ motion, speed: a.speed }))
  })
  function close(next: boolean) {
    if (!next && (atOpen.motion !== motion || atOpen.speed !== a.speed)) replayPage()
    onOpenChange(next)
  }
</script>

<Drawer {open} onOpenChange={close} side="end">
  <DrawerBackdrop />
  <DrawerContent aria-label={t("Appearance")} class="[--drawer-width:400px]">
    <DrawerHeader class="flex-row items-start justify-between gap-3 px-6 pt-6">
      <div class="flex flex-col gap-1">
        <DrawerTitle>{t("Appearance")}</DrawerTitle>
        <DrawerDescription>{t("How Frontdesk looks and moves on this device.")}</DrawerDescription>
      </div>
    </DrawerHeader>
    <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
      <AppearanceSections />
    </div>
    <div class="flex items-center justify-between gap-3 border-t border-border px-6 pt-4">
      <p class="text-[12px] text-muted-foreground">{t(changed ? "Some settings differ from the defaults." : "Everything is on its default.")}</p>
      <Button
        disabled={!changed}
        onclick={() => {
          store.actions.setAppearance(DEFAULT_APPEARANCE)
          frontdeskMotion.set("subtle")
        }}
      >
        <RotateCcw {...icon} />
        {t("Reset all")}
      </Button>
    </div>
  </DrawerContent>
</Drawer>
