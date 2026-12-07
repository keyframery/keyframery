<script lang="ts">
  /* Every appearance setting, each with its own reset. The drawer shows them as one column; Settings › Appearance
     has the room for two, so it asks for the look (theme, sidebar, density, direction) and the motion apart. */
  import { Monitor, Moon, Sun } from "@lucide/svelte"
  import { usePreference } from "@ui-sdk/svelte/preferences"

  import { SegmentedControl, SegmentedControlItem } from "$lib/components/keyframery/segmented-control"
  import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "$lib/components/keyframery/slider"
  import { cn } from "$lib/utils"

  import { accents, cards, frontdeskMotion, languages, layouts, motionLabels, skins, widths, type MotionStyleValue } from "./appearance-effects.svelte"
  import AppearanceChoice from "./appearance-choice.svelte"
  import Section from "./appearance-section.svelte"
  import { useT } from "./i18n"
  import { localeForLanguage } from "./format"
  import { icon } from "./kit"
  import MotionPreview from "./motion-preview.svelte"
  import { type Appearance, DEFAULT_APPEARANCE, useStore } from "./store.svelte"

  let { class: className, group }: { class?: string; group?: "look" | "motion" } = $props()
  const store = useStore()
  const t = useT()
  const set = store.actions.setAppearance
  const preference = usePreference(frontdeskMotion)
  let a = $derived(store.state.appearance)
  let motion = $derived(preference.current.value)

  /* Full width segmented controls, one item per choice, the same height everywhere. */
  const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
</script>

<div class={cn("flex flex-col divide-y divide-border", className)}>
  {#if group !== "motion"}
    <AppearanceChoice field="layout" title="Layout" hint="Choose where navigation sits." options={layouts} />
    <Section title="Theme" hint="System follows your device." changed={a.theme !== DEFAULT_APPEARANCE.theme} onReset={() => set({ theme: DEFAULT_APPEARANCE.theme })}>
      <SegmentedControl aria-label={t("Theme")} value={a.theme} onValueChange={(v) => { if (v) set({ theme: v as Appearance["theme"] }) }} class={fill}>
        <SegmentedControlItem value="light">
          <Sun {...icon} />
          {t("Light")}
        </SegmentedControlItem>
        <SegmentedControlItem value="dark">
          <Moon {...icon} />
          {t("Dark")}
        </SegmentedControlItem>
        <SegmentedControlItem value="system">
          <Monitor {...icon} />
          {t("System")}
        </SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <Section title="Sidebar" hint="Choose how the sidebar sits beside the page." changed={a.sidebar !== DEFAULT_APPEARANCE.sidebar} onReset={() => set({ sidebar: DEFAULT_APPEARANCE.sidebar })}>
      <SegmentedControl aria-label={t("Sidebar")} value={a.sidebar} onValueChange={(v) => { if (v) set({ sidebar: v as Appearance["sidebar"] }) }} class={fill}>
        <SegmentedControlItem value="inset">{t("Inset")}</SegmentedControlItem>
        <SegmentedControlItem value="floating">{t("Floating")}</SegmentedControlItem>
        <SegmentedControlItem value="plain">{t("Plain")}</SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <AppearanceChoice field="skin" title="Sidebar skin" hint="Set the sidebar’s surface color." options={skins} />
    <AppearanceChoice field="cards" title="Cards" hint="Choose how cards sit on the page." options={cards} />
    <AppearanceChoice field="width" title="Content width" hint="Set the reading width on wide screens." options={widths} />
    <AppearanceChoice field="accent" title="Accent color" hint="Used in charts, highlights and markers." options={accents} />
    <AppearanceChoice field="language" title="Language" hint="Choose the interface language." options={languages} />
    <Section title="Density" hint="Compact fits more rows on a screen." changed={a.density !== DEFAULT_APPEARANCE.density} onReset={() => set({ density: DEFAULT_APPEARANCE.density })}>
      <SegmentedControl aria-label={t("Density")} value={a.density} onValueChange={(v) => { if (v) set({ density: v as Appearance["density"] }) }} class={fill}>
        <SegmentedControlItem value="comfortable">{t("Comfortable")}</SegmentedControlItem>
        <SegmentedControlItem value="compact">{t("Compact")}</SegmentedControlItem>
      </SegmentedControl>
    </Section>
    <Section title="Direction" hint="Right to left mirrors the whole admin." changed={a.dir !== DEFAULT_APPEARANCE.dir} onReset={() => set({ dir: DEFAULT_APPEARANCE.dir })}>
      <SegmentedControl aria-label={t("Direction")} value={a.dir} onValueChange={(v) => { if (v) set({ dir: v as Appearance["dir"] }) }} class={fill}>
        <SegmentedControlItem value="ltr">{t("Left to right")}</SegmentedControlItem>
        <SegmentedControlItem value="rtl">{t("Right to left")}</SegmentedControlItem>
      </SegmentedControl>
    </Section>
  {/if}
  {#if group !== "look"}
    <Section title="Motion style" hint="How every panel, menu and number moves." changed={motion !== "subtle"} onReset={() => frontdeskMotion.set("subtle")}>
      <SegmentedControl
        aria-label={t("Motion style")}
        value={motion}
        onValueChange={(next, details) => {
          if (next) frontdeskMotion.set(next as MotionStyleValue, { reason: "press", event: details.event })
        }}
        class={cn(fill, "[--segmented-control-item-padding:0.375rem]")}
      >
        {#each frontdeskMotion.values as value (value)}
          <SegmentedControlItem {value}>{t(motionLabels[value])}</SegmentedControlItem>
        {/each}
      </SegmentedControl>
      <MotionPreview {motion} speed={a.speed} />
    </Section>
    <Section title="Motion speed" hint="Slower or quicker than the style's own pace." changed={a.speed !== DEFAULT_APPEARANCE.speed} onReset={() => set({ speed: DEFAULT_APPEARANCE.speed })}>
      <Slider
        aria-label={t("Motion speed")}
        value={a.speed}
        min={0.5}
        max={2}
        step={0.25}
        onValueChange={(v) => set({ speed: Array.isArray(v) ? v[0] : (v as number) })}
        locale={localeForLanguage(a.language)}
        format={{ maximumFractionDigits: 2 }}
        class="flex flex-col gap-2.5"
      >
        <div class="flex items-center justify-between text-[12px] text-muted-foreground">
          <span>{t("Quicker")}</span>
          <span class="font-medium text-foreground tabular-nums">
            <SliderValue>
              {#snippet children(state)}{state.text}×{/snippet}
            </SliderValue>
          </span>
          <span>{t("Slower")}</span>
        </div>
        <SliderControl>
          <SliderTrack>
            <SliderIndicator />
            <SliderThumb aria-label={t("Motion speed")} />
          </SliderTrack>
        </SliderControl>
      </Slider>
    </Section>
  {/if}
</div>
