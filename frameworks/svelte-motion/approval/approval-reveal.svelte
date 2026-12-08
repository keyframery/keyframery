<script module lang="ts">
  import type { HTMLAttributes } from "svelte/elements"

  export type ApprovalRevealProps = HTMLAttributes<HTMLDivElement> & { open: boolean }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { open, children, class: className, ...rest }: ApprovalRevealProps = $props()
  const base = "grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-[calc(320ms*var(--kf-speed,1))] ease-house data-open:grid-rows-[1fr] data-open:opacity-100 motion-reduce:transition-none"
</script>

<div data-slot="approval-reveal" data-open={open ? "" : undefined} inert={!open} class={cn(base, className)} {...rest}>
  <div class="min-h-0 overflow-hidden">{@render children?.()}</div>
</div>
