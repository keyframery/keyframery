<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireItemsProps = PartProps<ComponentProps<typeof parts.Items>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { itemsClass } from "./parts"
  let { class: className, ...rest }: QuestionnaireItemsProps = $props()
</script>

<parts.Items {...rest} class={cn(itemsClass, className)} />
