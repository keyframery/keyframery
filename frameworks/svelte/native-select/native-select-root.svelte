<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { NativeSelectRootPart } from "./parts"

  export type NativeSelectRootProps = PartProps<ComponentProps<typeof NativeSelectRootPart>>
</script>

<script lang="ts">
  let { value = $bindable(), ...rest }: NativeSelectRootProps = $props()
</script>

<NativeSelectRootPart {...rest} bind:value />
