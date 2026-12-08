<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CodeBlockContentProps = PartProps<ComponentProps<typeof parts.Content>>
</script>

<script lang="ts">
  /* The scrolling `pre`, on a slightly sunk ground. With no content it renders a styled line for every line of the code. */

  import { cn } from "$lib/utils"

  import CodeBlockLine from "./code-block-line.svelte"

  let { class: className, children: content, ...rest }: CodeBlockContentProps = $props()

  const base = cn(
    "isolate",
    "min-h-0 min-w-0 overflow-auto py-[var(--code-block-inset-y,0.75rem)] font-mono text-[length:var(--code-block-font,12.5px)] leading-[1.7] outline-none [scrollbar-width:thin]",
    "bg-[color-mix(in_oklab,var(--muted)_45%,var(--card))] dark:bg-[color-mix(in_oklab,var(--muted)_35%,var(--card))]",
    "group-data-[size=sm]/code-block:py-2 group-data-[size=sm]/code-block:text-[11.5px]",
    "data-wrap:whitespace-pre-wrap data-wrap:break-words",
  )
</script>

<parts.Content {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <code data-slot="code-block-code" class="block min-w-max in-data-wrap:min-w-0">
        {#each state.numbers as number (number)}
          <CodeBlockLine value={number} />
        {/each}
      </code>
    {/if}
  {/snippet}
</parts.Content>
