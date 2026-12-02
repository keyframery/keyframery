<script module lang="ts">
  import type { Snippet } from "svelte"
  import type { Preference } from "@ui-sdk/core"
  import type { SegmentedControlProps } from "../segmented-control"

  export type PreferenceSwitcherProps<Value extends string = string> =
    Omit<SegmentedControlProps<Value>, "value" | "defaultValue" | "onValueChange" | "children"> & {
      preference: Preference<Value>
      labels?: Partial<Record<Value, string | Snippet>>
    }
</script>

<script lang="ts" generics="Value extends string = string">
  import { Preferences } from "@ui-sdk/svelte/preferences"
  import Control from "./preference-control.svelte"

  let { preference, ...rest }: PreferenceSwitcherProps<Value> = $props()
</script>

{#key preference}
  {#if preference.global}
    <Preferences preferences={[preference]}>
      <Control {preference} {...rest} />
    </Preferences>
  {:else}
    <Control {preference} {...rest} />
  {/if}
{/key}
