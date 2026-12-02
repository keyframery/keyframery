<script module lang="ts">
  import type { SvelteHTMLElements } from "svelte/elements"
  import type { PartProps } from "$lib/keyframery"

  export type DatePickerFieldProps = PartProps<SvelteHTMLElements["div"]>
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import { cn } from "$lib/utils"
  import { pickerKey, type PickerContext } from "./context"

  let { class: className, children, ...rest }: DatePickerFieldProps = $props()
  const picker = getContext<PickerContext | undefined>(pickerKey)
  let element = $state<HTMLDivElement>()
  $effect.pre(() => {
    if (!picker) return
    picker.field = element
    return () => { if (picker.field === element) picker.field = undefined }
  })
</script>

<div data-slot="date-picker-field" {...rest} bind:this={element} class={cn("rounded-[10px] bg-[var(--date-picker-face,var(--background))] text-[13px] [--field-line:rgb(0_0_0/0.09)] dark:[--field-line:rgb(255_255_255/0.1)] shadow-[0_0_0_1px_var(--field-line),0_1px_2px_rgb(0_0_0/0.05)] dark:shadow-[0_0_0_1px_var(--field-line)] transition-[box-shadow,background-color] duration-[calc(150ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none! hover:[--field-line:rgb(0_0_0/0.16)] dark:hover:[--field-line:rgb(255_255_255/0.18)] flex h-[var(--date-picker-height,2.25rem)] w-full min-w-0 cursor-text items-center gap-1 pr-1 pl-3 text-muted-foreground has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-ring/25 has-[input:focus-visible]:[--field-line:var(--ring)] dark:has-[input:focus-visible]:[--field-line:var(--ring)] group-data-open/picker:[--field-line:var(--ring)] dark:group-data-open/picker:[--field-line:var(--ring)] group-data-open/picker:ring-[3px] group-data-open/picker:ring-ring/25 group-data-invalid/picker:ring-destructive/25! group-data-invalid/picker:[--field-line:var(--destructive)]! group-data-disabled/picker:cursor-not-allowed group-data-disabled/picker:bg-muted group-data-disabled/picker:[--field-line:rgb(0_0_0/0.06)] dark:group-data-disabled/picker:[--field-line:rgb(255_255_255/0.06)] group-data-readonly/picker:bg-muted/50", className)}>
  {@render children?.()}
</div>
