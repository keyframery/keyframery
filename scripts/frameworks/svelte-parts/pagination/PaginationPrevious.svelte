<script module lang="ts">
  import { PaginationPrevious as SdkStep } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationPreviousProps = PartProps<ComponentProps<typeof SdkStep>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  @@MOVES(PaginationPrevious)

  let { class: className, children: content, ...rest }: PaginationPreviousProps = $props()
</script>

<SdkStep aria-label={content ? undefined : "Previous page"} {...rest} @@ATTACH class={cn(@@CLASS(PaginationPrevious), className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9.5 3.5 5 8l4.5 4.5" />
      </svg>
    {/if}
  {/snippet}
</SdkStep>
