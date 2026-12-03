<script setup lang="ts">
import { Monitor, Moon, Sun } from "@lucide/vue"
import { computed, useAttrs } from "vue"

import { MotionStyleSwitcher, usePreference } from "@/components/keyframery/motion-style"
import { SegmentedControl, SegmentedControlItem } from "@/components/keyframery/segmented-control"
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack, SliderValue } from "@/components/keyframery/slider"
import { cn } from "@/lib/utils"

import { backroomMotion } from "../appearance"
import { icon } from "../kit"
import { DEFAULT_APPEARANCE, useStore } from "../store"
import AppearanceSection from "./AppearanceSection.vue"
import MotionPreview from "./MotionPreview.vue"

defineOptions({ inheritAttrs: false })
defineProps<{ group?: "look" | "motion" }>()
const attrs = useAttrs()
const { state, actions } = useStore()
const a = computed(() => state.appearance)
const motion = usePreference(backroomMotion)
const set = actions.setAppearance
const defaults = DEFAULT_APPEARANCE

/* The items share the row, as do their copies inside the moving key. */
const fill = "flex w-full [&>[data-slot=segmented-control-item]]:flex-1 [&_[data-slot=segmented-control-item-copy]]:flex-1"
function setTheme(value: string | null) {
  if (value === "light" || value === "dark" || value === "system") set({ theme: value })
}
function setSidebar(value: string | null) {
  if (value === "inset" || value === "floating" || value === "plain") set({ sidebar: value })
}
function setDensity(value: string | null) {
  if (value === "comfortable" || value === "compact") set({ density: value })
}
function setDir(value: string | null) {
  if (value === "ltr" || value === "rtl") set({ dir: value })
}
const setSpeed = (value: number | readonly number[]) => set({ speed: typeof value === "number" ? value : value[0] })
</script>

<template>
  <div :class="cn('flex flex-col divide-y divide-border', attrs.class as string)">
    <template v-if="group !== 'motion'">
      <AppearanceSection title="Theme" hint="System follows your device." :changed="a.theme !== defaults.theme" @reset="set({ theme: defaults.theme })">
        <SegmentedControl aria-label="Theme" :value="a.theme" :class="fill" @value-change="setTheme">
          <SegmentedControlItem value="light"><Sun v-bind="icon" /> Light</SegmentedControlItem>
          <SegmentedControlItem value="dark"><Moon v-bind="icon" /> Dark</SegmentedControlItem>
          <SegmentedControlItem value="system"><Monitor v-bind="icon" /> System</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceSection title="Sidebar" hint="Inset sets the page on a sheet; floating lifts the sidebar." :changed="a.sidebar !== defaults.sidebar" @reset="set({ sidebar: defaults.sidebar })">
        <SegmentedControl aria-label="Sidebar style" :value="a.sidebar" :class="fill" @value-change="setSidebar">
          <SegmentedControlItem value="inset">Inset</SegmentedControlItem>
          <SegmentedControlItem value="floating">Floating</SegmentedControlItem>
          <SegmentedControlItem value="plain">Plain</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceSection title="Density" hint="Compact fits more rows on a screen." :changed="a.density !== defaults.density" @reset="set({ density: defaults.density })">
        <SegmentedControl aria-label="Density" :value="a.density" :class="fill" @value-change="setDensity">
          <SegmentedControlItem value="comfortable">Comfortable</SegmentedControlItem>
          <SegmentedControlItem value="compact">Compact</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
      <AppearanceSection title="Direction" hint="Right to left mirrors the whole admin." :changed="a.dir !== defaults.dir" @reset="set({ dir: defaults.dir })">
        <SegmentedControl aria-label="Reading direction" :value="a.dir" :class="fill" @value-change="setDir">
          <SegmentedControlItem value="ltr">Left to right</SegmentedControlItem>
          <SegmentedControlItem value="rtl">Right to left</SegmentedControlItem>
        </SegmentedControl>
      </AppearanceSection>
    </template>
    <template v-if="group !== 'look'">
      <AppearanceSection title="Motion style" hint="How every panel, menu and number moves." :changed="motion.value !== 'subtle'" @reset="backroomMotion.set('subtle')">
        <MotionStyleSwitcher :preference="backroomMotion" :class="cn(fill, '[--segmented-control-item-padding:0.375rem]')" />
        <MotionPreview :motion="motion.value" :speed="a.speed" :in-panel="!group" />
      </AppearanceSection>
      <AppearanceSection title="Motion speed" hint="Slower or quicker than the style's own pace." :changed="a.speed !== defaults.speed" @reset="set({ speed: defaults.speed })">
        <Slider
          aria-label="Motion speed"
          :value="a.speed"
          :min="0.5"
          :max="2"
          :step="0.25"
          :format="{ maximumFractionDigits: 2 }"
          class="flex flex-col gap-2.5"
          @value-change="setSpeed"
        >
          <div class="flex items-center justify-between text-[12px] text-muted-foreground">
            <span>Quicker</span>
            <span class="font-medium text-foreground tabular-nums">
              <SliderValue v-slot="{ state: valueState }">{{ valueState.text }}×</SliderValue>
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
      </AppearanceSection>
    </template>
  </div>
</template>
