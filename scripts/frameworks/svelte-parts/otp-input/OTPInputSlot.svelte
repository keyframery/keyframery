<script module lang="ts">
  import { OTPInputSlot as SdkOTPInputSlot } from "@ui-sdk/svelte/otp-input"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type OTPInputSlotProps = PartProps<ComponentProps<typeof SdkOTPInputSlot>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"

  let { class: className, children: content, index, style, ...rest }: OTPInputSlotProps = $props()
  const classes = @@CLASS(OTPInputSlot)
  const digitClass = @@CLASS(OTPInputSlot,1)
</script>

<SdkOTPInputSlot {...rest} {index} style={`--kf-i: ${index};${style ?? ""}`} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if state.char}
      {#key state.char}
        <span class={digitClass}>{state.char}</span>
      {/key}
    {/if}
  {/snippet}
</SdkOTPInputSlot>
