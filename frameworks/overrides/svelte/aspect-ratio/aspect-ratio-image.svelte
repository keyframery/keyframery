<script module lang="ts">
  import type { ComponentProps, Snippet } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/svelte/avatar"

  export type AspectRatioImageProps = Omit<PartProps<ComponentProps<typeof AvatarImage>>, "children"> & {
    /** A placeholder while the image is loading. */
    children?: Snippet
    onLoadingStatusChange?: ComponentProps<typeof Avatar>["onLoadingStatusChange"]
  }
</script>

<script lang="ts">
  /* The photo in the frame: UI SDK's avatar primitive, which knows when an image has loaded or failed. It fades up
     out of an 18px blur and a 1.08 zoom once it has loaded, so a photo never paints in strips; a new src plays it
     again. Until then the default slot (a placeholder) shows. The blur, zoom and rise scale with --kf-flourish.
     `onLoadingStatusChange` runs when the image starts loading, loads or fails. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, src, alt = "", onLoadingStatusChange, ...rest }: AspectRatioImageProps = $props()

  const base = cn(
    "absolute inset-0 size-full object-cover",
    "[transition:opacity_calc(460ms*var(--kf-speed,1))_var(--ease-house),filter_calc(760ms*var(--kf-speed,1))_var(--ease-house),scale_calc(900ms*var(--kf-speed,1))_var(--ease-spring),translate_calc(900ms*var(--kf-speed,1))_var(--ease-spring)]",
    "not-data-[loading-status=loaded]:translate-y-[calc(0.5rem*var(--kf-flourish,1))] not-data-[loading-status=loaded]:scale-[calc(1+0.08*var(--kf-flourish,1))] not-data-[loading-status=loaded]:opacity-0 not-data-[loading-status=loaded]:blur-[calc(18px*var(--kf-flourish,1))]",
    "starting:translate-y-[calc(0.5rem*var(--kf-flourish,1))] starting:scale-[calc(1+0.08*var(--kf-flourish,1))] starting:opacity-0 starting:blur-[calc(18px*var(--kf-flourish,1))]",
    "motion-reduce:transition-none!",
    "[object-fit:var(--aspect-ratio-fit,cover)] [object-position:var(--aspect-ratio-position-x,50%)_var(--aspect-ratio-position-y,50%)]",
    "saturate-[var(--aspect-ratio-saturation,1)] contrast-[var(--aspect-ratio-contrast,1)] brightness-[var(--aspect-ratio-brightness,1)]",
  )
</script>

{#key src}
  <Avatar
    role={alt ? 'img' : undefined}
    aria-label={alt || undefined}
    aria-hidden={alt ? undefined : true}
    class="absolute inset-0 block overflow-hidden"
    {onLoadingStatusChange}
  >
    <AvatarImage {src} {alt} {...rest} class={cn(base, className)} />
    {#if content}
      <AvatarFallback class="absolute inset-0 block" children={content} />
    {/if}
  </Avatar>
{/key}
