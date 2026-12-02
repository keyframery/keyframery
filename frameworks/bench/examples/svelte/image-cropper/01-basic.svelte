<script lang="ts">
// Box with handles
// Drag the selection to move it and its handles to resize it. `onCropChange` gives the crop in the image's own pixels.

import {
  type ImageCrop,
  ImageCropper,
  ImageCropperGrid,
  ImageCropperHandle,
  ImageCropperImage,
  ImageCropperSelection,
  ImageCropperViewport,
} from "$lib/components/keyframery/image-cropper"

const handles = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const

let crop = $state<ImageCrop>()

function setCrop(next: typeof crop | ((previous: typeof crop) => typeof crop)) {
  crop = typeof next === "function" ? next(crop) : next
}
</script>

<div class="flex w-full max-w-[380px] flex-col gap-2">
  <ImageCropper src="/demo/lake.jpg" aria-label="Crop photo" onCropChange={setCrop}>
    <ImageCropperViewport>
      <ImageCropperImage alt="A lake between mountains" />
      <ImageCropperSelection>
        <ImageCropperGrid />
      </ImageCropperSelection>
      {#each handles as position (position)}
        <ImageCropperHandle position={position} />
      {/each}
    </ImageCropperViewport>
  </ImageCropper>
  <span class="text-[12px] text-muted-foreground tabular-nums">{crop ? `${Math.round(crop.width ?? 0)} × ${Math.round(crop.height ?? 0)} px` : "Loading…"}</span>
</div>
