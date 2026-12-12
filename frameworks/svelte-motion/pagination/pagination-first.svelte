<script module lang="ts">
  import { PaginationFirst as SdkStep } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationFirstProps = PartProps<ComponentProps<typeof SdkStep>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import * as kf from "$lib/components/keyframery/core/motion-moves-core"
  import { move, type Move } from "$lib/keyframery-motion"
  const moves: Move[] = [kf.engine, (el) => kf.press(el, { scale: 0.08 })]

  let { class: className, children: content, ...rest }: PaginationFirstProps = $props()
</script>

<SdkStep aria-label={content ? undefined : "First page"} {...rest} {@attach move(moves)} class={cn("relative inline-flex h-[var(--pagination-size,2rem)] min-w-[var(--pagination-size,2rem)] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-[var(--pagination-key-radius,9px)] px-2 text-[13px] leading-none font-medium text-[color:var(--pagination-ink,var(--muted-foreground))] tabular-nums whitespace-nowrap outline-none select-none [&_svg]:size-4 [&_svg]:shrink-0 transition-[color,background-color,scale] duration-[calc(200ms*var(--kf-speed,1))] hover:text-[color:var(--pagination-selected-ink,var(--foreground))] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-muted motion-reduce:transition-none! hover:bg-foreground/[0.045] data-disabled:cursor-default data-disabled:opacity-40 data-disabled:hover:bg-transparent data-disabled:hover:text-[color:var(--pagination-ink,var(--muted-foreground))]", className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5" />
      </svg>
    {/if}
  {/snippet}
</SdkStep>
