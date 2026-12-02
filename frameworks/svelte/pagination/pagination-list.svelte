<script module lang="ts">
  import { PaginationList as SdkList } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationListProps = PartProps<ComponentProps<typeof SdkList>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import PaginationEllipsis from "./pagination-ellipsis.svelte"
  import PaginationItem from "./pagination-item.svelte"
  import PaginationLink from "./pagination-link.svelte"
  import PaginationNext from "./pagination-next.svelte"
  import PaginationPrevious from "./pagination-previous.svelte"

  let { class: className, children: content, ...rest }: PaginationListProps = $props()
</script>

<SdkList {...rest} class={cn("relative isolate [anchor-scope:--kf-page] before:pointer-events-none before:absolute before:-z-10 before:opacity-0 before:content-[''] before:[position-anchor:--kf-page] before:top-[anchor(top)] before:right-[anchor(right)] before:bottom-[anchor(bottom)] before:left-[anchor(left)] before:[transition:top_calc(340ms*var(--kf-speed,1))_var(--ease-spring),right_calc(340ms*var(--kf-speed,1))_var(--ease-spring),bottom_calc(340ms*var(--kf-speed,1))_var(--ease-spring),left_calc(340ms*var(--kf-speed,1))_var(--ease-spring),opacity_calc(160ms*var(--kf-speed,1))_var(--ease-house)] has-[[data-slot=pagination-link][data-current]]:before:opacity-100 motion-reduce:before:[transition:none]! flex items-center gap-[var(--pagination-gap,0.125rem)] rounded-[var(--pagination-radius,12px)] bg-[var(--pagination-track,var(--muted))] p-1 shadow-[inset_0_1px_2px_rgb(0_0_0/0.07),inset_0_0_0_1px_rgb(0_0_0/0.035)] dark:shadow-[inset_0_1px_2px_rgb(0_0_0/0.5),inset_0_0_0_1px_rgb(255_255_255/0.04)] before:rounded-[var(--pagination-key-radius,9px)] before:bg-[var(--pagination-key,var(--background))] before:shadow-[0_0_0_1px_rgb(0_0_0/0.06),0_1px_1px_rgb(0_0_0/0.05),0_3px_6px_-2px_rgb(0_0_0/0.1)] dark:before:bg-[var(--pagination-key,var(--accent))] dark:before:shadow-[0_0_0_1px_rgb(255_255_255/0.07),inset_0_1px_0_rgb(255_255_255/0.08),0_2px_6px_-1px_rgb(0_0_0/0.6)]", className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <PaginationItem><PaginationPrevious /></PaginationItem>
      {#each state.items as item (item)}
        <PaginationItem>
          {#if typeof item === "number"}
            <PaginationLink page={item} />
          {:else}
            <PaginationEllipsis />
          {/if}
        </PaginationItem>
      {/each}
      <PaginationItem><PaginationNext /></PaginationItem>
    {/if}
  {/snippet}
</SdkList>
