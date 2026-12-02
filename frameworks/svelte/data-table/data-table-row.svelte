<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type DataTableRowProps = PartProps<SdkPartProps<"tr", StateOf<typeof dataTable, "row">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { dataTable } from "$lib/components/keyframery/core/data-table-core"

  let { value, ...props }: DataTableRowProps = $props()
  const part = usePart(dataTable, "row", () => ({ value }))
</script>

{#if part.present}<Part tag="tr" {part} {props} />{/if}
