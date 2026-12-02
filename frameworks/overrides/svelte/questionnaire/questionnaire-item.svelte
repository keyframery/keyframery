<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireItemProps = PartProps<ComponentProps<typeof parts.Item>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { setContext } from "svelte"
  import { itemClass, itemKey } from "./parts"
  let { name, class: className, ...rest }: QuestionnaireItemProps = $props()
  setContext(itemKey, () => name)
</script>

<parts.Item {...rest} class={cn(itemClass, className)} {name} />
