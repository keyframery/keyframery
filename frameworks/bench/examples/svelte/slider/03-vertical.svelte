<script lang="ts">
// Vertical
// `orientation="vertical"` stands it up, for an equaliser or a zoom control.

import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "$lib/components/keyframery/slider"
</script>

<div class="flex h-[160px] gap-6">
  {#each [40, 70, 55, 30] as value, i (i)}
    <Slider defaultValue={value} orientation="vertical" aria-label={`Band ${i + 1}`}>
      <SliderControl>
        <SliderTrack>
          <SliderIndicator />
          <SliderThumb />
        </SliderTrack>
      </SliderControl>
    </Slider>
  {/each}
</div>
