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

<div data-slot="date-picker-field" {...rest} bind:this={element} class={cn(@@CLASS(DatePickerField,0), className)}>
  {@render children?.()}
</div>
