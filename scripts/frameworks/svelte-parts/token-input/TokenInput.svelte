<script module lang="ts">
  import { TokenInput as SdkTokenInput } from "@ui-sdk/svelte/token-input"
  import type { ComponentProps } from "svelte"
  import type { PartProps, SpeedProps } from "$lib/keyframery"

  export type TokenInputProps = PartProps<ComponentProps<typeof SdkTokenInput>> & SpeedProps
</script>

<script lang="ts">
  import { MotionSpeed } from "$lib/keyframery"
  import TokenInputToken from "./token-input-token.svelte"
  import TokenInputTokenRemove from "./token-input-token-remove.svelte"

  let { speed, token: content, value = $bindable(), ...rest }: TokenInputProps = $props()
</script>

<MotionSpeed {speed}>
  <SdkTokenInput {...rest} bind:value={() => value, (next) => { value = next }}>
    {#snippet token(token)}
      {#if content}
        {@render content(token)}
      {:else}
        <TokenInputToken>
          {token.label}<TokenInputTokenRemove />
        </TokenInputToken>
      {/if}
    {/snippet}
  </SdkTokenInput>
</MotionSpeed>
