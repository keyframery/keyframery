<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { TraceDescriptionPart, traceDescriptionClass } from "./parts"

  export type TraceDescriptionProps = PartProps<ComponentProps<typeof TraceDescriptionPart>>
</script>

<script lang="ts">
  /* A count or a duration after the title. It never truncates. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TraceDescriptionProps = $props()
</script>

<TraceDescriptionPart {...rest} class={cn(traceDescriptionClass, className)} children={content} />
