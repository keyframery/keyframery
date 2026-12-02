<script lang="ts">
// In a popover
// Wrap the parts in `ColorPickerPopover`. The trigger shows the current colour with `ColorPickerSwatch`.

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerAreaThumb,
  ColorPickerContent,
  ColorPickerInput,
  ColorPickerPopover,
  ColorPickerSlider,
  ColorPickerSliderThumb,
  ColorPickerSwatch,
  ColorPickerTrigger,
} from "$lib/components/keyframery/color-picker"

let color = $state("#0090ff")

function setColor(next: typeof color | ((previous: typeof color) => typeof color)) {
  color = typeof next === "function" ? next(color) : next
}
</script>

<ColorPicker value={color} onValueChange={setColor} format="hex" aria-label="Label colour">
  <ColorPickerPopover>
    <ColorPickerTrigger aria-label="Change colour">
      <ColorPickerSwatch />
      <span class="tabular-nums uppercase">{color}</span>
    </ColorPickerTrigger>
    <ColorPickerContent>
      <ColorPickerArea>
        <ColorPickerAreaThumb />
      </ColorPickerArea>
      <ColorPickerSlider channel="hue">
        <ColorPickerSliderThumb />
      </ColorPickerSlider>
      <ColorPickerInput aria-label="Hex" class="uppercase" />
    </ColorPickerContent>
  </ColorPickerPopover>
</ColorPicker>
