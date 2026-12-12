<script module lang="ts">
  import { PaginationFirst as SdkStep } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationFirstProps = PartProps<ComponentProps<typeof SdkStep>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  @@MOVES(PaginationFirst)

  let { class: className, children: content, ...rest }: PaginationFirstProps = $props()
</script>

<SdkStep aria-label={content ? undefined : "First page"} {...rest} @@ATTACH class={cn(@@CLASS(PaginationFirst), className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 3.5 3.5 8 8 12.5M12.5 3.5 8 8l4.5 4.5" />
      </svg>
    {/if}
  {/snippet}
</SdkStep>
