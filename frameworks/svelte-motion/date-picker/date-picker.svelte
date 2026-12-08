<script module lang="ts">
  import { DatePicker as SdkDatePicker } from "@ui-sdk/svelte/date-picker"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type DatePickerProps = PartProps<ComponentProps<typeof SdkDatePicker>> & SpeedProps
</script>

<script lang="ts">
  import { setContext } from "svelte"
  import { speedValue, useSpeed, withSpeedStyle } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import DatePickerContent from "./date-picker-content.svelte"
  import DatePickerField from "./date-picker-field.svelte"
  import DatePickerInput from "./date-picker-input.svelte"
  import DatePickerTrigger from "./date-picker-trigger.svelte"
  import { pickerKey, type PickerContext } from "./context"

  let { speed, class: className, style, children: content, mode, months = 1, presentation = "auto", value = $bindable(), open = $bindable(), month = $bindable(), onMonthChange, onOpenChange, ...rest }: DatePickerProps = $props()
  const count = $derived(Math.max(1, Math.floor(months) || 1))
  const shown = { current: null as string | null }
  let direction = $state<PickerContext["direction"]>("none")
  let field = $state<HTMLDivElement>()
  setContext<PickerContext>(pickerKey, {
    shown,
    get months() { return count },
    get direction() { return direction },
    get field() { return field },
    set field(element) { field = element },
  })
  useSpeed(() => speed)
</script>

<SdkDatePicker
  {...rest}
  {mode}
  {months}
  {presentation}
  bind:value
  bind:open
  bind:month
  class={cn("group/picker flex w-full flex-col gap-1.5", className)}
  style={withSpeedStyle(style, speedValue(speed))}
  onMonthChange={(next, details) => {
    direction = shown.current && next < shown.current ? "previous" : "next"
    onMonthChange?.(next, details)
  }}
  onOpenChange={(next, details) => {
    direction = "none"
    onOpenChange?.(next, details)
  }}
>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <DatePickerField>
        <DatePickerInput />
        {#if mode === "range"}
          <span aria-hidden="true" class="px-1 text-muted-foreground/70">–</span>
          <DatePickerInput end />
        {/if}
        <DatePickerTrigger />
      </DatePickerField>
      <DatePickerContent />
    {/if}
  {/snippet}
</SdkDatePicker>
