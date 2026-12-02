<script module lang="ts">
  import { PaginationList as SdkList } from "@ui-sdk/svelte/pagination"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PaginationListProps = PartProps<ComponentProps<typeof SdkList>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import PaginationEllipsis from "./pagination-ellipsis.svelte"
  import PaginationItem from "./pagination-item.svelte"
  import PaginationLink from "./pagination-link.svelte"
  import PaginationNext from "./pagination-next.svelte"
  import PaginationPrevious from "./pagination-previous.svelte"

  let { class: className, children: content, ...rest }: PaginationListProps = $props()
</script>

<SdkList {...rest} class={cn(@@CLASS(PaginationList,0), className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <PaginationItem><PaginationPrevious /></PaginationItem>
      {#each state.items as item (item)}
        <PaginationItem>
          {#if typeof item === "number"}
            <PaginationLink page={item} />
          {:else}
            <PaginationEllipsis />
          {/if}
        </PaginationItem>
      {/each}
      <PaginationItem><PaginationNext /></PaginationItem>
    {/if}
  {/snippet}
</SdkList>
