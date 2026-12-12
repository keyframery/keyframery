<script module lang="ts">
  import { PaginationNext as SdkStep } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationNextProps = PartProps<ComponentProps<typeof SdkStep>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  @@MOVES(PaginationNext)

  let { class: className, children: content, ...rest }: PaginationNextProps = $props()
</script>

<SdkStep aria-label={content ? undefined : "Next page"} {...rest} @@ATTACH class={cn(@@CLASS(PaginationNext), className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6.5 3.5 11 8l-4.5 4.5" />
      </svg>
    {/if}
  {/snippet}
</SdkStep>
