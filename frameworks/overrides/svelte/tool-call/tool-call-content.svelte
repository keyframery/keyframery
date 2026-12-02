<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { CollapsiblePanel } from "@ui-sdk/svelte/collapsible"

  export type ToolCallContentProps = PartProps<ComponentProps<typeof CollapsiblePanel>>
</script>

<script lang="ts">
  /* The body: opens to its real height under a hairline, its sections rising in one after another. */

  import { cn } from "$lib/utils"
  import { contentClass } from "./parts"

  let { class: className, children: content, ...rest }: ToolCallContentProps = $props()
</script>

<CollapsiblePanel {...rest} class={cn(contentClass, className)} children={content} />
