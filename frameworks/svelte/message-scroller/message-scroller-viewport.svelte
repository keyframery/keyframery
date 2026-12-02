<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ScrollAreaViewport } from "$lib/components/keyframery/scroll-area"

  export type MessageScrollerViewportProps = PartProps<ComponentProps<typeof ScrollAreaViewport>>
</script>

<script lang="ts">
  /* The real scroller, a `log`, so screen readers hear new messages as they arrive. Name it with `aria-label`. */
  let { role = "log", ...rest }: MessageScrollerViewportProps = $props()
</script>

<ScrollAreaViewport {...rest} {role} />
