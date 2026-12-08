<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { NativeSelectValuePart, valueMotion } from "./parts"

  export type NativeSelectValueProps = PartProps<ComponentProps<typeof NativeSelectValuePart>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: NativeSelectValueProps = $props()

</script>

<NativeSelectValuePart {...rest} class={cn(valueMotion, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#key state.changes}
        {#if state.changes > 0 && state.previous}
          <span data-slot="native-select-value-previous" class="animate-[kf-native-select-out_calc(220ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-house)_forwards] motion-reduce:hidden">
            {state.previous}
          </span>
        {/if}
        <span class={cn(state.changes > 0 && "animate-[kf-native-select-in_calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_both] motion-reduce:animate-none")}>
          {state.label}
        </span>
      {/key}
    {/if}
  {/snippet}
</NativeSelectValuePart>
