import { ImageCropper, ImageCropperImage, ImageCropperSelection, ImageCropperViewport } from "@/components/keyframery/image-cropper"

export default function Usage() {
  return (
    <ImageCropper class="w-full" src="/demo/coast-1.jpg" aria-label="Crop photo">
      <ImageCropperViewport>
        <ImageCropperImage alt="" />
        <ImageCropperSelection />
      </ImageCropperViewport>
    </ImageCropper>
  )
}
