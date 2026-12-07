<script setup lang="ts">
/* Every appearance setting, each with its own reset. The drawer shows them as one column; Settings › Appearance
   has the room for two, so it asks for the look (theme, sidebar, density, direction) and the motion apart. */
import { Monitor, Moon, Sun } from "@lucide/vue"
import { usePreference } from "@ui-sdk/vue/preferences"
import { computed, useAttrs } from "vue"

import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/keyframery/slider"
import { cn } from "@/lib/utils"

import { accents, cards, frontdeskMotion, languages, layouts, motionLabels, skins, widths, type MotionStyleValue } from "../appearance"
import { useT } from "../i18n"
import { localeForLanguage } from "../format"
import { icon } from "../kit"
import { type Appearance, DEFAULT_APPEARANCE, useStore } from "../store"
import AppearanceChoice from "./AppearanceChoice.vue"
import AppearanceSection from "./AppearanceSection.vue"
import MotionPreview from "./MotionPreview.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ group?: "look" | "motion" }>()
const attrs = useAttrs()
const { state, actions } = useStore()
const t = useT()
const a = computed(() => state.appearance)
const motion = usePreference(frontdeskMotion)
const set = actions.setAppearance
const defaults = DEFAULT_APPEARANCE

/* Full width segmented controls, one item per choice, the same height everywhere. */
const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
const pick = <K extends "theme" | "sidebar" | "density" | "dir">(key: K) => (value: unknown) => {
  if (value) set({ [key]: value as Appearance[K] })
}
const setMotion = (next: unknown, details: { event?: Event }) => {
  if (next) frontdeskMotion.set(next as MotionStyleValue, { reason: "press", event: details?.event })
}
const setSpeed = (value: number | readonly number[]) => set({ speed: Array.isArray(value) ? value[0] : (value as number) })
</script>

<template>
  <div :class="cn('flex flex-col divide-y divide-border', attrs.class as string | undefined)">
    <template v-if="group !== 'motion'">
      <AppearanceChoice field="layout" title="Layout" hint="Choose where navigation sits." :options="layouts" />
      <AppearanceSection title="Theme" hint="System follows your device." :changed="a.theme !== defaults.theme" @reset="set({ theme: defaults.theme })">
        <SegmentedControl :aria-label="t('Theme')" :value="a.theme" :class="fill" @value-change="pick('theme')($event)">
          <SegmentedControlItem value="light">
            <Sun v-bind="icon" />
            {{ t("Light") }}
          </SegmentedControlItem>
          <SegmentedControlItem value="dark">
            <Moon v-bind="icon" />
            {{ t("Dark") }}
          </SegmentedControlItem>
          <SegmentedControlItem value="system">
            <Monitor v-bind="icon" />
            {{ t("System") }}
          </SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceSection title="Sidebar" hint="Choose how the sidebar sits beside the page." :changed="a.sidebar !== defaults.sidebar" @reset="set({ sidebar: defaults.sidebar })">
        <SegmentedControl :aria-label="t('Sidebar')" :value="a.sidebar" :class="fill" @value-change="pick('sidebar')($event)">
          <SegmentedControlItem value="inset">{{ t("Inset") }}</SegmentedControlItem>
          <SegmentedControlItem value="floating">{{ t("Floating") }}</SegmentedControlItem>
          <SegmentedControlItem value="plain">{{ t("Plain") }}</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceChoice field="skin" title="Sidebar skin" hint="Set the sidebar’s surface color." :options="skins" />
      <AppearanceChoice field="cards" title="Cards" hint="Choose how cards sit on the page." :options="cards" />
      <AppearanceChoice field="width" title="Content width" hint="Set the reading width on wide screens." :options="widths" />
      <AppearanceChoice field="accent" title="Accent color" hint="Used in charts, highlights and markers." :options="accents" />
      <AppearanceChoice field="language" title="Language" hint="Choose the interface language." :options="languages" />
      <AppearanceSection title="Density" hint="Compact fits more rows on a screen." :changed="a.density !== defaults.density" @reset="set({ density: defaults.density })">
        <SegmentedControl :aria-label="t('Density')" :value="a.density" :class="fill" @value-change="pick('density')($event)">
          <SegmentedControlItem value="comfortable">{{ t("Comfortable") }}</SegmentedControlItem>
          <SegmentedControlItem value="compact">{{ t("Compact") }}</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceSection title="Direction" hint="Right to left mirrors the whole admin." :changed="a.dir !== defaults.dir" @reset="set({ dir: defaults.dir })">
        <SegmentedControl :aria-label="t('Direction')" :value="a.dir" :class="fill" @value-change="pick('dir')($event)">
          <SegmentedControlItem value="ltr">{{ t("Left to right") }}</SegmentedControlItem>
          <SegmentedControlItem value="rtl">{{ t("Right to left") }}</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
    </template>
    <template v-if="group !== 'look'">
      <AppearanceSection title="Motion style" hint="How every panel, menu and number moves." :changed="motion.value !== 'subtle'" @reset="frontdeskMotion.set('subtle')">
        <SegmentedControl :aria-label="t('Motion style')" :value="motion.value" :class="cn(fill, '[--segmented-control-item-padding:0.375rem]')" @value-change="setMotion">
          <SegmentedControlItem v-for="value in frontdeskMotion.values" :key="value" :value="value">{{ t(motionLabels[value]) }}</SegmentedControlItem>
        </SegmentedControl>
        <MotionPreview :motion="motion.value" :speed="a.speed" />
      </AppearanceSection>
      <AppearanceSection title="Motion speed" hint="Slower or quicker than the style's own pace." :changed="a.speed !== defaults.speed" @reset="set({ speed: defaults.speed })">
        <Slider
          :aria-label="t('Motion speed')"
          :value="a.speed"
          :min="0.5"
          :max="2"
          :step="0.25"
          :locale="localeForLanguage(a.language)"
          :format="{ maximumFractionDigits: 2 }"
          class="flex flex-col gap-2.5"
          @value-change="setSpeed"
        >
          <div class="flex items-center justify-between text-[12px] text-muted-foreground">
            <span>{{ t("Quicker") }}</span>
            <span class="font-medium text-foreground tabular-nums">
              <SliderValue v-slot="{ state: valueState }">{{ valueState.text }}×</SliderValue>
            </span>
            <span>{{ t("Slower") }}</span>
          </div>
          <SliderControl>
            <SliderTrack>
              <SliderIndicator />
              <SliderThumb :aria-label="t('Motion speed')" />
            </SliderTrack>
          </SliderControl>
        </Slider>
      </AppearanceSection>
    </template>
  </div>
</template>
