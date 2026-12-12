<script lang="ts">
import { ImageCropper, ImageCropperImage, ImageCropperSelection, ImageCropperViewport } from "$lib/components/keyframery/image-cropper"
</script>

<ImageCropper src="/demo/coast-1.jpg" aria-label="Crop photo">
  <ImageCropperViewport>
    <ImageCropperImage alt="" />
    <ImageCropperSelection />
  </ImageCropperViewport>
</ImageCropper>
