<script lang="ts">
  import { Monitor, Moon, Sun } from "@lucide/svelte"

  import { MotionStyleSwitcher, usePreference } from "$lib/components/keyframery/motion-style"
  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "$lib/components/keyframery/slider"
  import { cn } from "$lib/utils"

  import { backroomMotion } from "./appearance-effects.svelte"
  import Section from "./appearance-section.svelte"
  import MotionPreview from "./motion-preview.svelte"
  import { icon } from "./kit"
  import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store.svelte"

  let { class: className, group }: { class?: string; group?: "look" | "motion" } = $props()
  const store = useStore()
  const set = store.actions.setAppearance
  const preference = usePreference(backroomMotion)
  let a = $derived(store.state.appearance)
  let motion = $derived(preference.current.value)

  /* Full width segmented controls and their inert label copies share the row. */
  const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
</script>

<div class={cn("flex flex-col divide-y divide-border", className)}>
  {#if group !== "motion"}
    <Section title="Theme" hint="System follows your device." changed={a.theme !== DEFAULT_APPEARANCE.theme} onReset={() => set({ theme: DEFAULT_APPEARANCE.theme })}>
      <SegmentedControl aria-label="Theme" value={a.theme} onValueChange={(v) => { if (v) set({ theme: v as Appearance["theme"] }) }} class={fill}>
        <SegmentedControlItem value="light">
          <Sun {...icon} />
          Light
        </SegmentedControlItem>
        <SegmentedControlItem value="dark">
          <Moon {...icon} />
          Dark
        </SegmentedControlItem>
        <SegmentedControlItem value="system">
          <Monitor {...icon} />
          System
        </SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <Section title="Sidebar" hint="Inset sets the page on a sheet; floating lifts the sidebar." changed={a.sidebar !== DEFAULT_APPEARANCE.sidebar} onReset={() => set({ sidebar: DEFAULT_APPEARANCE.sidebar })}>
      <SegmentedControl aria-label="Sidebar style" value={a.sidebar} onValueChange={(v) => { if (v) set({ sidebar: v as Appearance["sidebar"] }) }} class={fill}>
        <SegmentedControlItem value="inset">Inset</SegmentedControlItem>
        <SegmentedControlItem value="floating">Floating</SegmentedControlItem>
        <SegmentedControlItem value="plain">Plain</SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <Section title="Density" hint="Compact fits more rows on a screen." changed={a.density !== DEFAULT_APPEARANCE.density} onReset={() => set({ density: DEFAULT_APPEARANCE.density })}>
      <SegmentedControl aria-label="Density" value={a.density} onValueChange={(v) => { if (v) set({ density: v as Appearance["density"] }) }} class={fill}>
        <SegmentedControlItem value="comfortable">Comfortable</SegmentedControlItem>
        <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <Section title="Direction" hint="Right to left mirrors the whole admin." changed={a.dir !== DEFAULT_APPEARANCE.dir} onReset={() => set({ dir: DEFAULT_APPEARANCE.dir })}>
      <SegmentedControl aria-label="Reading direction" value={a.dir} onValueChange={(v) => { if (v) set({ dir: v as Appearance["dir"] }) }} class={fill}>
        <SegmentedControlItem value="ltr">Left to right</SegmentedControlItem>
        <SegmentedControlItem value="rtl">Right to left</SegmentedControlItem>
      </SegmentedControl>
    </Section>
  {/if}
  {#if group !== "look"}
    <Section title="Motion style" hint="How every panel, menu and number moves." changed={motion !== "subtle"} onReset={() => backroomMotion.set("subtle")}>
      <MotionStyleSwitcher preference={backroomMotion} class={cn(fill, "[--segmented-control-item-padding:0.375rem]")} />
      <MotionPreview {motion} speed={a.speed} inPanel={!group} />
    </Section>
    <Section title="Motion speed" hint="Slower or quicker than the style's own pace." changed={a.speed !== DEFAULT_APPEARANCE.speed} onReset={() => set({ speed: DEFAULT_APPEARANCE.speed })}>
      <Slider
        aria-label="Motion speed"
        value={a.speed}
        min={0.5}
        max={2}
        step={0.25}
        onValueChange={(v) => set({ speed: Array.isArray(v) ? v[0] : v })}
        format={{ maximumFractionDigits: 2 }}
        class="flex flex-col gap-2.5"
      >
        <div class="flex items-center justify-between text-[12px] text-muted-foreground">
          <span>Quicker</span>
          <span class="font-medium text-foreground tabular-nums">
            <SliderValue>
              {#snippet children(state)}{state.text}×{/snippet}
            </SliderValue>
          </span>
          <span>Slower</span>
        </div>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb aria-label="Motion speed" />
          </SliderTrack>
        </SliderControl>
      </Slider>
    </Section>
  {/if}
</div>
