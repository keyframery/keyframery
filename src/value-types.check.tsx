/* Compiled by `pnpm check` (tsc), never bundled or published: a component keeps the value type it is given, as
   UI SDK's does, so swapping the import never turns "a" | "b" into string. From
   github.com/keyframery/keyframery/issues/2. scripts/check-sdk-contracts.mjs covers every other generic part. */
import * as MotionRadio from "@/components/motion/primitives/radio"
import * as MotionSegmented from "@/components/motion/primitives/segmented-control"
import * as MotionToggle from "@/components/motion/primitives/toggle"
import * as PrimitiveRadio from "@/components/primitives/radio"
import * as PrimitiveSegmented from "@/components/primitives/segmented-control"
import * as PrimitiveToggle from "@/components/primitives/toggle"
import { Accordion, AccordionItem } from "@/components/ui/accordion"
import { CheckboxGroup } from "@/components/ui/checkbox"
import { RadioGroup } from "@/components/ui/radio"
import { SegmentedControl } from "@/components/ui/segmented-control"
import { Slider } from "@/components/ui/slider"
import { Tabs } from "@/components/ui/tabs"
import { ToggleGroup } from "@/components/ui/toggle"

type Choice = "a" | "b"
declare const one: Choice
declare const many: Choice[]
declare const range: number[]
declare function acceptOne(value: Choice | null): void
declare function acceptMany(value: Choice[]): void
declare function acceptNumber(value: number): void
declare function acceptRange(value: number[]): void

export const explicit = [
  <PrimitiveRadio.RadioGroup<Choice> value={one} />,
  <PrimitiveToggle.ToggleGroup<Choice> value={many} />,
  <PrimitiveSegmented.SegmentedControl<Choice> value={one} />,
  <MotionRadio.RadioGroup<Choice> value={one} />,
  <MotionToggle.ToggleGroup<Choice> value={many} />,
  <MotionSegmented.SegmentedControl<Choice> value={one} />,
  <RadioGroup<Choice> value={one} speed="fast" />,
  <ToggleGroup<Choice> value={many} />,
  <SegmentedControl<Choice> value={one} />,
  <CheckboxGroup<Choice> value={many} />,
  <Tabs<Choice> value={one} />,
  <Accordion<Choice> value={many} />,
  <AccordionItem<Choice> value="a" />,
]

export const inferred = [
  <PrimitiveRadio.RadioGroup value={one} onValueChange={(v) => acceptOne(v)} />,
  <PrimitiveToggle.ToggleGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <PrimitiveSegmented.SegmentedControl value={one} onValueChange={(v) => acceptOne(v)} />,
  <MotionRadio.RadioGroup value={one} onValueChange={(v) => acceptOne(v)} />,
  <MotionToggle.ToggleGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <MotionSegmented.SegmentedControl value={one} onValueChange={(v) => acceptOne(v)} />,
  <RadioGroup value={one} onValueChange={(v) => acceptOne(v)} />,
  <ToggleGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <SegmentedControl value={one} onValueChange={(v) => acceptOne(v)} />,
  <CheckboxGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <Tabs value={one} onValueChange={(v) => acceptOne(v)} />,
  <Accordion value={many} onValueChange={(v) => acceptMany(v)} />,
  <Slider value={5} onValueChange={(v) => acceptNumber(v)} />,
  <Slider value={range} onValueChange={(v) => acceptRange(v)} />,
]

export const rejected = [
  // @ts-expect-error "c" is not a Choice
  <RadioGroup<Choice> value="c" />,
  // @ts-expect-error "c" is not a Choice
  <PrimitiveToggle.ToggleGroup<Choice> value={["c"]} />,
  // @ts-expect-error "c" is not a Choice
  <AccordionItem<Choice> value="c" />,
]
