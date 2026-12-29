<script setup lang="ts">
/* Every wrapper keeps the value type it is given, as @ui-sdk/vue's part does: a RadioGroup of "a" | "b" never
   hands its handler a plain string. vue-tsc only, like PropsTypes.vue. */
import { CheckboxGroup } from "@/components/keyframery/checkbox"
import { RadioGroup } from "@/components/keyframery/radio"
import { SegmentedControl } from "@/components/keyframery/segmented-control"
import { Slider } from "@/components/keyframery/slider"
import { ToggleGroup } from "@/components/keyframery/toggle"

type Choice = "a" | "b"
defineProps<{ one: Choice; many: Choice[]; level: number }>()
const acceptOne = (value: Choice | null) => value
const acceptMany = (value: Choice[]) => value
const acceptNumber = (value: number) => value
</script>

<template>
  <RadioGroup :value="one" speed="fast" @value-change="(v) => acceptOne(v)" />
  <SegmentedControl :value="one" @value-change="(v) => acceptOne(v)" />
  <ToggleGroup :value="many" @value-change="(v) => acceptMany(v)" />
  <CheckboxGroup :value="many" @value-change="(v) => acceptMany(v)" />
  <Slider :value="level" @value-change="(v) => acceptNumber(v)" />
</template>
