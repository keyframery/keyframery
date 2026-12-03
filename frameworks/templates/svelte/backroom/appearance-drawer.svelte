<script lang="ts">
  import { RotateCcw } from "@lucide/svelte"
  import { untrack } from "svelte"

  import { Button } from "$lib/components/keyframery/button"
  import { Drawer, DrawerBackdrop, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "$lib/components/keyframery/drawer"
  import { usePreference } from "$lib/components/keyframery/motion-style"

  import { backroomMotion } from "./appearance-effects.svelte"
  import AppearanceSections from "./appearance-sections.svelte"
  import { icon } from "./kit"
  import { useShellState } from "./shell-state.svelte"
  import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store.svelte"

  let { open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void } = $props()
  const store = useStore()
  const { actions } = store
  const { replayPage } = useShellState()
  const preference = usePreference(backroomMotion)
  let appearance = $derived(store.state.appearance)
  let motion = $derived(preference.current.value)
  let changed = $derived(
    (Object.keys(DEFAULT_APPEARANCE) as (keyof Appearance)[]).some((key) => appearance[key] !== DEFAULT_APPEARANCE[key]) ||
      motion !== "subtle",
  )

  /* Capture how the page was moving when the drawer opened. */
  let atOpen = untrack(() => ({ motion, speed: appearance.speed }))
  $effect(() => {
    if (open) atOpen = untrack(() => ({ motion, speed: appearance.speed }))
  })
  function close(next: boolean) {
    if (!next && (atOpen.motion !== motion || atOpen.speed !== appearance.speed)) replayPage()
    onOpenChange(next)
  }
</script>

<Drawer {open} onOpenChange={close} side="end">
  <DrawerBackdrop />
  <DrawerContent aria-label="Appearance" class="[--drawer-width:400px]">
    <DrawerHeader class="flex-row items-start justify-between gap-3 px-6 pt-6">
      <div class="flex flex-col gap-1">
        <DrawerTitle>Appearance</DrawerTitle>
        <DrawerDescription>How Backroom looks and moves on this device.</DrawerDescription>
      </div>
    </DrawerHeader>
    <div class="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
      <AppearanceSections />
    </div>
    <div class="flex items-center justify-between gap-3 border-t border-border px-6 pt-4">
      <p class="text-[12px] text-muted-foreground">{changed ? "Some settings differ from the defaults." : "Everything is on its default."}</p>
      <Button
        disabled={!changed}
        onclick={() => {
          actions.setAppearance(DEFAULT_APPEARANCE)
          backroomMotion.set("subtle")
        }}
      >
        <RotateCcw {...icon} />
        Reset all
      </Button>
    </div>
  </DrawerContent>
</Drawer>
