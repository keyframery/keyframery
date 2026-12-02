<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import type { TraceStatus } from "$lib/components/keyframery/core/trace-core"
  import { TraceLinePart, traceLineClass } from "./parts"

  type OwnProps = { status?: TraceStatus }

  export type TraceLineProps = Omit<PartProps<ComponentProps<typeof TraceLinePart>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One step. `status`: "running", "error" or "pending"; leave it out for a step that finished. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, status, ...rest }: TraceLineProps = $props()
</script>

<TraceLinePart {...rest} {status} class={cn(traceLineClass, className)} children={content} />
