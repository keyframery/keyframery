import { omit, type ComponentProps } from "solid-js"
import type { JSX } from "@solidjs/web"
/* Animated aspect ratio, on UI SDK's core. UI SDK ships no aspect ratio, so the frame is defined
   in `../../../../src/components/core/aspect-ratio` with `definePrimitive` and rendered here. The image inside
   is UI SDK's own avatar primitive (`@ui-sdk/solid/avatar`), which already knows when an image
   has loaded or failed, under a name that fits a photo. This file adds motion only. Colours,
   radii and shadows stay yours.

   - A new `ratio` is reached on a spring: the frame reshapes instead of snapping.
   - `AspectRatioImage` fades up out of an 18px blur and a 1.08 zoom once it has loaded, so a
     photo never paints in strips. A new `src` plays it again. Until then, its children (a
     placeholder) show. The blur, zoom and rise scale with --kf-flourish; the fade always plays. */

import { Avatar, AvatarFallback, AvatarImage } from "@ui-sdk/solid/avatar"
import { createParts } from "@ui-sdk/solid/primitive"

import { aspectRatio } from "../../../../src/components/core/aspect-ratio"
import { cn } from "../utils"

/* `class` may be a string or a function of the part's state: keep both working. */
function withClass<C>(theirs: C, ...base: string[]): C {
  return (typeof theirs === "function"
    ? (state: unknown) => cn(...base, (theirs as (state: unknown) => string | undefined)(state))
    : cn(...base, theirs as string | undefined)) as C
}

const { Root: AspectRatioRoot } = createParts(aspectRatio, { root: "div" })

function AspectRatio(input: ComponentProps<typeof AspectRatioRoot>) {
  const props = omit(input, "class")
  return (
    <AspectRatioRoot
      class={withClass(input.class, "relative transition-[aspect-ratio] duration-[calc(620ms*var(--kf-speed,1))] ease-spring motion-reduce:transition-none")}
      {...props}
    />
  )
}

type AvatarProps = ComponentProps<typeof Avatar>

function AspectRatioImage(input: Omit<ComponentProps<typeof AvatarImage>, "children"> & {
  /** Shown until the image has loaded, and if it fails: a colour, a blurred thumbnail, a caption. */
  children?: JSX.Element
  /** Runs when the image starts loading, loads or fails. */
  onLoadingStatusChange?: AvatarProps["onLoadingStatusChange"]
}) {
  const props = omit(input, "src", "alt", "class", "children", "onLoadingStatusChange")
  return (
    /* Keyed by the source, so each new photo gets its own entrance. The frame is the image for
       screen readers and agents: it carries the description, and is hidden when there is none. */
    <Avatar
      onLoadingStatusChange={input.onLoadingStatusChange}
      role={(input.alt ?? "") ? "img" : undefined}
      aria-label={(input.alt ?? "") || undefined}
      aria-hidden={(input.alt ?? "") ? undefined : "true"}
      class="absolute inset-0 block overflow-hidden"
    >
      <AvatarImage
        src={input.src}
        alt={(input.alt ?? "")}
        class={withClass(input.class, "absolute inset-0 size-full object-cover",
          "[transition:opacity_calc(460ms*var(--kf-speed,1))_var(--ease-house),filter_calc(760ms*var(--kf-speed,1))_var(--ease-house),scale_calc(900ms*var(--kf-speed,1))_var(--ease-spring),translate_calc(900ms*var(--kf-speed,1))_var(--ease-spring)]",
          "not-data-[loading-status=loaded]:translate-y-[calc(0.5rem*var(--kf-flourish,1))] not-data-[loading-status=loaded]:scale-[calc(1+0.08*var(--kf-flourish,1))] not-data-[loading-status=loaded]:opacity-0 not-data-[loading-status=loaded]:blur-[calc(18px*var(--kf-flourish,1))]",
          "starting:translate-y-[calc(0.5rem*var(--kf-flourish,1))] starting:scale-[calc(1+0.08*var(--kf-flourish,1))] starting:opacity-0 starting:blur-[calc(18px*var(--kf-flourish,1))]",
          "motion-reduce:transition-none!")}
        {...props}
      />
      {input.children !== undefined && <AvatarFallback class="absolute inset-0 block">{input.children}</AvatarFallback>}
    </Avatar>
  )
}

export { AspectRatio, AspectRatioImage }
