<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { iconMotion, NativeSelectIconPart } from "./parts"

  export type NativeSelectIconProps = PartProps<ComponentProps<typeof NativeSelectIconPart>>
</script>

<script lang="ts">
  /* The chevron. With no content it draws the house chevron. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: NativeSelectIconProps = $props()
</script>

<NativeSelectIconPart {...rest} class={cn(iconMotion, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="m4.5 6.25 3.5 3.5 3.5-3.5"></path>
      </svg>
    {/if}
  {/snippet}
</NativeSelectIconPart>
