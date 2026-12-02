<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ComboboxItemIndicator } from "@ui-sdk/svelte/combobox"

  type OwnProps = { keepMounted?: boolean
  }

  export type FilterOptionIndicatorProps = Omit<PartProps<ComponentProps<typeof ComboboxItemIndicator>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A box that fills and draws its check when the option is chosen. The press and the draw scale with
     --kf-flourish; the fill stays. */
  import { cn } from "$lib/utils"
  let { class: className, keepMounted = true, ...rest }: FilterOptionIndicatorProps = $props()
  const base = cn(
    "grid size-4 shrink-0 place-items-center rounded-[5px] text-transparent",
    "shadow-[inset_0_0_0_1px_rgb(0_0_0/0.18)] dark:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.2)]",
    "transition-[background-color,box-shadow,scale] duration-[calc(320ms*var(--kf-speed,1))] ease-pop",
    "data-selected:bg-[var(--filter-accent,var(--primary))] data-selected:text-primary-foreground data-selected:shadow-[inset_0_0_0_1px_var(--filter-accent,var(--primary))]",
    "group-active/item:scale-[calc(1-0.12*var(--kf-flourish,1))]",
    "[&_path]:[stroke-dasharray:1_2] [&_path]:[stroke-dashoffset:1.2] [&_path]:transition-[stroke-dashoffset] [&_path]:delay-[calc(60ms*var(--kf-speed,1)*var(--kf-flourish,1))] [&_path]:duration-[calc(260ms*var(--kf-speed,1)*var(--kf-flourish,1))] [&_path]:ease-house",
    "data-selected:[&_path]:[stroke-dashoffset:0] group-data-starting-style/content:[&_path]:[stroke-dashoffset:1.2]!",
    "motion-reduce:transition-none! motion-reduce:[&_path]:transition-none!",
  )
</script>

<ComboboxItemIndicator {keepMounted} {...rest} class={cn(base, className)}>
  <svg
    viewBox="0 0 16 16"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path d="m3.5 8.5 3 3 6-7" pathLength="1"></path>
  </svg>
</ComboboxItemIndicator>
