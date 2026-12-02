<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Collapsible } from "$lib/components/keyframery/collapsible"

  export type TraceCollapsibleProps = PartProps<ComponentProps<typeof Collapsible>>
</script>

<script lang="ts">
  /* A row that expands: Keyframery's collapsible. It takes the props of Collapsible. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: TraceCollapsibleProps = $props()
</script>

<Collapsible data-trace="" {...rest} class={cn('w-full min-w-0', className)} children={content} />
