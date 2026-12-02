<script lang="ts">
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport } from "$lib/components/keyframery/carousel"
</script>

<Carousel aria-label="Photos">
  <CarouselViewport>
    <CarouselContent>
      <CarouselItem>Slide 1</CarouselItem>
      <CarouselItem>Slide 2</CarouselItem>
    </CarouselContent>
  </CarouselViewport>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>
