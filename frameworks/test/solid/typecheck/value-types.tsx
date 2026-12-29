/* Types only: every wrapper keeps the value type it is given, as @ui-sdk/solid's part does.
   Run: npx tsc -p frameworks/test/solid/tsconfig.typecheck.json */
import * as Motion from "../../../solid-motion/radio"
import { CheckboxGroup } from "../../../solid/checkbox"
import { RadioGroup } from "../../../solid/radio"
import { SegmentedControl } from "../../../solid/segmented-control"
import { Slider } from "../../../solid/slider"
import { Tabs } from "../../../solid/tabs"
import { Tree } from "../../../solid/tree"
import { ToggleGroup } from "../../../solid/toggle"

type Choice = "a" | "b"
declare const one: Choice
declare const many: Choice[]
declare function acceptOne(value: Choice | null): void
declare function acceptMany(value: Choice[]): void
declare function acceptNumber(value: number): void

export const checked = () => [
  <RadioGroup<Choice> value={one} speed="fast" />,
  <RadioGroup value={one} onValueChange={(v) => acceptOne(v)} />,
  <Motion.RadioGroup value={one} onValueChange={(v) => acceptOne(v)} />,
  <ToggleGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <SegmentedControl value={one} onValueChange={(v) => acceptOne(v)} />,
  <CheckboxGroup value={many} onValueChange={(v) => acceptMany(v)} />,
  <Tabs value={one} onValueChange={(v) => acceptOne(v)} />,
  <Tree mode="multiple" />,
  <Slider value={5} onValueChange={(v) => acceptNumber(v)} />,
  // @ts-expect-error "c" is not a Choice
  <RadioGroup<Choice> value="c" />,
]
