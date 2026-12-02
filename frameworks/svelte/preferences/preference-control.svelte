<script lang="ts" generics="Value extends string">
  import { untrack } from "svelte"
  import { usePreference } from "@ui-sdk/svelte/preferences"
  import { SegmentedControl, SegmentedControlItem } from "../segmented-control"
  import { cn } from "$lib/utils"
  import type { PreferenceSwitcherProps } from "./preference-switcher.svelte"

  let { preference, labels, class: className, style, ...rest }: PreferenceSwitcherProps<Value> = $props()
  const state = usePreference(untrack(() => preference))
  const words = (value: string) => value.replace(/[-_]+/g, " ").replace(/^./, (first) => first.toUpperCase())
  const theme = "--segmented-control-track:var(--preferences-track,var(--muted));" +
    "--segmented-control-key:var(--preferences-key,var(--kf-preferences-key));" +
    "--segmented-control-ink:var(--preferences-ink,var(--muted-foreground));" +
    "--segmented-control-selected-ink:var(--preferences-selected-ink,var(--foreground));" +
    "--segmented-control-height:var(--preferences-height,2rem);" +
    "--segmented-control-radius:var(--preferences-radius,12px);" +
    "--segmented-control-key-radius:var(--preferences-key-radius,9px);" +
    "--segmented-control-gap:var(--preferences-gap,0.125rem);"
  const appearance = "[--kf-preferences-key:var(--background)] dark:[--kf-preferences-key:var(--accent)]"
</script>

<SegmentedControl
  value={state.current.value}
  onValueChange={(next, details) => {
    if (next) preference.set(next, { reason: "press", event: details.event })
  }}
  {...rest}
  class={cn(appearance, className)}
  style={theme + (style ?? "")}
>
  {#each preference.values as option (option)}
    {@const label = labels?.[option]}
    <SegmentedControlItem value={option}>
      {#if typeof label === "function"}
        {@render label()}
      {:else}
        {label ?? words(option)}
      {/if}
    </SegmentedControlItem>
  {/each}
</SegmentedControl>
