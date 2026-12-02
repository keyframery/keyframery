<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps, type Speed, MotionSpeed } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { speed?: Speed }

  export type BreadcrumbProps = Omit<PartProps<ComponentProps<typeof parts.Root>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Animated breadcrumb on UI SDK's core (src/components/primitives/breadcrumb.tsx) with the Keyframery look
     (src/components/ui/breadcrumb.tsx): quiet links in the muted colour, the current page in the foreground,
     small chevrons between them.
     - Cascade: on first render the crumbs and separators arrive one after another from the left.
     - Direction: a crumb added later slides in from the right with a blur, right away.
     - Draw: each separator's chevron draws itself as it arrives.
     - A link's underline grows from its start on hover or keyboard focus.
     The cascade, the slide-in and the chevron draw scale with --kf-flourish. */

  let { children: content, speed, ...rest }: BreadcrumbProps = $props()

  const label = $derived((rest["aria-label"] as string | undefined) ?? "Breadcrumb")
</script>

<MotionSpeed {speed}>
  <parts.Root aria-label={label} {...rest} children={content} />
</MotionSpeed>
