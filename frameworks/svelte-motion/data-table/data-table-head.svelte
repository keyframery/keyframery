<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"
  import type { PartProps } from "$lib/keyframery"

  export type DataTableHeadProps = PartProps<SdkPartProps<"th", StateOf<typeof dataTable, "head">>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"
  import { dataTable } from "$lib/components/keyframery/core/data-table-core"

  let { value, ...props }: DataTableHeadProps = $props()
  const part = usePart(dataTable, "head", () => ({ value }))
</script>

{#if part.present}<Part tag="th" {part} {props} />{/if}
