<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { TraceTitlePart, traceTitleClass } from "./parts"

  export type TraceTitleProps = PartProps<ComponentProps<typeof TraceTitlePart>>
</script>

<script lang="ts">
  /* The light runs across a running title. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TraceTitleProps = $props()
</script>

<TraceTitlePart {...rest} class={cn(traceTitleClass, className)} children={content} />
