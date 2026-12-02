<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { CollapsiblePanel } from "@ui-sdk/svelte/collapsible"
  import type { PartProps } from "$lib/keyframery"

  export type ReasoningContentProps = PartProps<ComponentProps<typeof CollapsiblePanel>> & {
    /** A Markdown string. Use children for custom markup. */
    text?: string
  }
</script>

<script lang="ts">
  import { getContext } from "svelte"
  import { Markdown } from "$lib/components/keyframery/markdown"
  import { cn } from "$lib/utils"
  import { contentClass, markdownClass, ReasoningContext } from "./parts"

  let { text, class: className, children: content, ...rest }: ReasoningContentProps = $props()
  let scroller = $state<HTMLDivElement>()
  const readStreaming = getContext<(() => boolean) | undefined>(ReasoningContext)
  const streaming = $derived(readStreaming?.() ?? false)

  $effect(() => {
    if (!scroller || !streaming) return
    const element = scroller
    const follow = () => { element.scrollTop = element.scrollHeight }
    const observer = new MutationObserver(follow)
    observer.observe(element, { childList: true, characterData: true, subtree: true })
    follow()
    return () => observer.disconnect()
  })
</script>

<CollapsiblePanel {...rest} class={cn(contentClass, className)}>
  {#snippet children(state)}
    <div bind:this={scroller} data-slot="reasoning-scroll">
      {#if text !== undefined}
        <Markdown content={text} {streaming} caret={false} class={markdownClass} />
      {:else}
        {@render content?.(state)}
      {/if}
    </div>
  {/snippet}
</CollapsiblePanel>
