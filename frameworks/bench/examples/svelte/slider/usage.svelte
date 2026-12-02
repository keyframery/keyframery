<script lang="ts">
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from "$lib/components/keyframery/slider"
</script>

<Slider defaultValue={50} aria-label="Volume">
  <SliderControl>
    <SliderTrack>
      <SliderIndicator />
      <SliderThumb />
    </SliderTrack>
  </SliderControl>
</Slider>
