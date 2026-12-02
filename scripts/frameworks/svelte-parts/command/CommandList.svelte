<script module lang="ts">
  import { CommandList as SdkCommandList } from "@ui-sdk/svelte/command"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type CommandListProps = PartProps<ComponentProps<typeof SdkCommandList>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"
  import CommandItems from "./command-items.svelte"

  let { class: className, children: content, ...rest }: CommandListProps = $props()
  const classes = @@CLASS(CommandList)
</script>

<SdkCommandList {...rest} class={cn(classes, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else if state.items}
      <CommandItems items={state.items} />
    {/if}
  {/snippet}
</SdkCommandList>
