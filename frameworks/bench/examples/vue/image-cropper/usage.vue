<script setup lang="ts">
import { ImageCropper, ImageCropperImage, ImageCropperSelection, ImageCropperViewport } from "@/components/keyframery/image-cropper"
</script>

<template>
  <ImageCropper class="w-full" src="/demo/coast-1.jpg" aria-label="Crop photo">
    <ImageCropperViewport>
      <ImageCropperImage alt="" />
      <ImageCropperSelection />
    </ImageCropperViewport>
  </ImageCropper>
</template>
