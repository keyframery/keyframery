<script module lang="ts">
  import { PaginationLast as SdkStep } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationLastProps = PartProps<ComponentProps<typeof SdkStep>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  @@MOVES(PaginationLast)

  let { class: className, children: content, ...rest }: PaginationLastProps = $props()
</script>

<SdkStep aria-label={content ? undefined : "Last page"} {...rest} @@ATTACH class={cn(@@CLASS(PaginationLast), className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 3.5 12.5 8 8 12.5M3.5 3.5 8 8l-4.5 4.5" />
      </svg>
    {/if}
  {/snippet}
</SdkStep>
