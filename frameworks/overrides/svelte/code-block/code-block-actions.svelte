<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CodeBlockActionsProps = PartProps<ComponentProps<typeof parts.Actions>>
</script>

<script lang="ts">
  /* Buttons at the end of the header. As a direct child of CodeBlock it floats over the code's corner and shows on hover or focus. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CodeBlockActionsProps = $props()

  const base = "ms-auto flex shrink-0 items-center gap-1 [[data-slot=code-block]>&]:absolute [[data-slot=code-block]>&]:end-2 [[data-slot=code-block]>&]:top-2 [[data-slot=code-block]>&]:z-10 [[data-slot=code-block]>&]:opacity-0 [[data-slot=code-block]>&]:transition-opacity [[data-slot=code-block]>&]:duration-[calc(150ms*var(--kf-speed,1))] group-hover/code-block:[[data-slot=code-block]>&]:opacity-100 group-focus-within/code-block:[[data-slot=code-block]>&]:opacity-100 group-data-copied/code-block:[[data-slot=code-block]>&]:opacity-100 pointer-coarse:[[data-slot=code-block]>&]:opacity-100 motion-reduce:transition-none"
</script>

<parts.Actions {...rest} class={cn(base, className)} children={content} />
