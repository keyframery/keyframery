<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { ScrollAreaScrollToEnd } from "@ui-sdk/svelte/scroll-area"

  export type MessageScrollerButtonProps = PartProps<ComponentProps<typeof ScrollAreaScrollToEnd>>
</script>

<script lang="ts">
  /* Jump to latest: UI SDK's scroll-to-end button, as a small key centred over the bottom edge. It
     rises with a pop once the reader scrolls away and takes the primary colour while new messages wait. */
  import { cn } from "$lib/utils"
  import MessageScrollerLabel from "./message-scroller-label.svelte"
  import { buttonClass } from "./parts"

  let { class: className, children: content, ...rest }: MessageScrollerButtonProps = $props()
</script>

<ScrollAreaScrollToEnd {...rest} class={cn(buttonClass, className)}>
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
        <path d="M8 3v10M3.75 8.75 8 13l4.25-4.25"></path>
      </svg>
      <MessageScrollerLabel />
    {/if}
  {/snippet}
</ScrollAreaScrollToEnd>
