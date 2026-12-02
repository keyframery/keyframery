<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type BreadcrumbSeparatorProps = PartProps<ComponentProps<typeof parts.Separator>>
</script>

<script lang="ts">
  /* Draws a chevron unless you pass your own mark; it arrives with the crumbs and its stroke draws itself. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: BreadcrumbSeparatorProps = $props()

  const base =
    "transition-[opacity,translate,filter] duration-[calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring starting:opacity-0 starting:translate-x-4 starting:blur-[4px] rtl:starting:-translate-x-4 [transition-delay:calc((min(sibling-index(),12)-1)*calc(36ms*var(--kf-speed,1))*var(--kf-flourish,1))] group-data-settled/breadcrumb:[transition-delay:0ms] motion-reduce:transition-none! inline-flex text-[color:var(--breadcrumb-separator,color-mix(in_oklab,var(--muted-foreground)_60%,transparent))] [&>svg]:size-[var(--breadcrumb-icon-size,0.875rem)]"
</script>

<parts.Separator {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        class="rtl:-scale-x-100"
      >
        <path
          d="m6.5 3.5 4.5 4.5-4.5 4.5"
          pathLength="1"
          class="[stroke-dasharray:1] [stroke-dashoffset:0] starting:[stroke-dashoffset:1] [transition:stroke-dashoffset_calc(300ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_calc(80ms*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:[transition:none]!"
        ></path>
      </svg>
    {/if}
  {/snippet}
</parts.Separator>
