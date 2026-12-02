<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { CollapsiblePanel } from "$lib/components/keyframery/collapsible"

  export type TraceCollapsibleContentProps = PartProps<ComponentProps<typeof CollapsiblePanel>>
</script>

<script lang="ts">
  /* The detail hangs off a hairline under the line's icon. Its children rise in one after another, so
     pass rows or blocks straight inside. */

  import { cn } from "$lib/utils"
  import { traceContentClass } from "./parts"

  let { class: className, children: content, ...rest }: TraceCollapsibleContentProps = $props()
</script>

<CollapsiblePanel {...rest} class={cn(traceContentClass, className)} children={content} />
