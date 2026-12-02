<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type BreadcrumbPageProps = PartProps<ComponentProps<typeof parts.Page>>
</script>

<script lang="ts">
  /* This page. When a link becomes the page, its colour eases over. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: BreadcrumbPageProps = $props()

  const base = "[transition:color_calc(200ms*var(--kf-speed,1))_var(--ease-house)] motion-reduce:[transition:none]! inline-flex items-center gap-[var(--breadcrumb-item-gap,0.375rem)] font-medium text-[color:var(--breadcrumb-current,var(--foreground))] [&_svg]:size-[var(--breadcrumb-icon-size,0.875rem)] [&_svg]:shrink-0"
</script>

<parts.Page {...rest} class={cn(base, className)} children={content} />
