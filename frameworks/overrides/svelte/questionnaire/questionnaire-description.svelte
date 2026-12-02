<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireDescriptionProps = Omit<PartProps<ComponentProps<typeof parts.Description>>, "name">
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { useItemName, descriptionClass } from "./parts"
  let { class: className, ...rest }: QuestionnaireDescriptionProps = $props()
  const name = useItemName("QuestionnaireDescription")
</script>

<parts.Description {...rest} class={cn(descriptionClass, className)} name={name()} />
