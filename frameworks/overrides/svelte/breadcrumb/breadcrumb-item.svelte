<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type BreadcrumbItemProps = PartProps<ComponentProps<typeof parts.Item>>
</script>

<script lang="ts">
  /* Arrives from the side, out of a blur. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: BreadcrumbItemProps = $props()

  const base = "transition-[opacity,translate,filter] duration-[calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring starting:opacity-0 starting:translate-x-4 starting:blur-[4px] rtl:starting:-translate-x-4 [transition-delay:calc((min(sibling-index(),12)-1)*calc(36ms*var(--kf-speed,1))*var(--kf-flourish,1))] group-data-settled/breadcrumb:[transition-delay:0ms] motion-reduce:transition-none! inline-flex min-w-0 items-center gap-[var(--breadcrumb-item-gap,0.375rem)]"
</script>

<parts.Item {...rest} class={cn(base, className)} children={content} />
