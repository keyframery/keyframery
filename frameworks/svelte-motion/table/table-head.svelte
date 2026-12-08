<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps } from "$lib/keyframery"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import { tableHead, type TableHeadOptions } from "$lib/components/keyframery/core/table-core"

  export type TableHeadProps = TableHeadOptions & Omit<PartProps<SdkPartProps<"th", StateOf<typeof tableHead, "head">>>, keyof TableHeadOptions>
</script>

<script lang="ts">
  import { Part, usePart, usePrimitive } from "@ui-sdk/svelte/primitive"
  import { cn } from "$lib/utils"
  import { arrowClass, headClass } from "./parts"

  let { sort, defaultSort, onSort, onSortChange, class: className, children: content, ...rest }: TableHeadProps = $props()
  const id = $props.id()
  const handle = usePrimitive(tableHead, () => ({ id, sort, defaultSort, onSort, onSortChange }))
  const head = usePart(handle, "head")
  const button = usePart(handle, "sort")
  const arrow = usePart(handle, "sort-arrow")
</script>

{#snippet headContent(state: StateOf<typeof tableHead, "head">)}
  {#if state.sortable}
    <Part tag="button" part={button} props={{ children: sortContent }} />
  {:else}
    {@render content?.(state)}
  {/if}
{/snippet}

{#snippet sortContent()}
  {@render content?.(head.state)}
  {#if arrow.present}
    <svg
      {...arrow.slot({
        viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", "stroke-width": 1.5,
        "stroke-linecap": "round", "stroke-linejoin": "round", class: arrowClass,
      })}
    >
      <path d="M8 12.5v-9M4.5 7 8 3.5 11.5 7" />
    </svg>
  {/if}
{/snippet}

{#if head.present}
  <Part tag="th" part={head} props={{ ...rest, class: cn(headClass, className), children: headContent }} />
{/if}
