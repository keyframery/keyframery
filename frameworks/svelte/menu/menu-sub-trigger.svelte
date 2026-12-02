<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuSubTrigger as SdkSubTrigger } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuSubTriggerProps = PartProps<ComponentProps<typeof SdkSubTrigger>>

  const baseClass = "data-highlighted:[anchor-name:--kf-hl] data-open:[anchor-name:--kf-hl] [&>svg:last-child]:transition-[translate] [&>svg:last-child]:duration-[calc(380ms*var(--kf-speed,1))] [&>svg:last-child]:ease-spring data-open:[&>svg:last-child]:translate-x-[calc(0.125rem*var(--kf-flourish,1))] rtl:data-open:[&>svg:last-child]:-translate-x-[calc(0.125rem*var(--kf-flourish,1))] motion-reduce:[&>svg:last-child]:transition-none relative flex min-h-[var(--menu-row-height,2rem)] cursor-default items-center gap-2 rounded-[var(--menu-item-radius,8px)] px-2 py-1.5 text-[13px] leading-4 outline-none select-none data-highlighted:text-[color:var(--menu-ink,var(--accent-foreground))] data-disabled:text-muted-foreground/60 data-disabled:data-highlighted:text-muted-foreground/60 [[data-has-icons]>&:not([data-has-icon])]:ps-8 [[data-has-icons]>[role=group]>&:not([data-has-icon])]:ps-8 data-open:text-[color:var(--menu-ink,var(--accent-foreground))]"
</script>

<script lang="ts">
  let { class: className, children: content, ...rest }: MenuSubTriggerProps = $props()
</script>

<SdkSubTrigger {...rest} class={cn(baseClass, className)}>
  {#snippet children(state)}
    {@render content?.(state)}
    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ms-auto -me-0.5 size-4 shrink-0 text-muted-foreground rtl:-scale-x-100">
      <path d="m6 3.5 4.5 4.5L6 12.5" />
    </svg>
  {/snippet}
</SdkSubTrigger>
