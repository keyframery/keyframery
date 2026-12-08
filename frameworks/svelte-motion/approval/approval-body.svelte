<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type ApprovalBodyProps = PartProps<ComponentProps<typeof parts.Body>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, children: content, ...rest }: ApprovalBodyProps = $props()
  const base = cn(
    "grid grid-rows-[1fr] transition-[grid-template-rows,opacity] duration-[calc(380ms*var(--kf-speed,1))] ease-house",
    "data-resolved:grid-rows-[0fr] data-resolved:opacity-0 data-resolved:duration-[calc(320ms*var(--kf-speed,1))]",
    "motion-reduce:transition-none",
  )
</script>

<parts.Body {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    <div class="min-h-0 overflow-hidden">{@render content?.(state)}</div>
  {/snippet}
</parts.Body>
