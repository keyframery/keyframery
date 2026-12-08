<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireChoiceLabelProps = PartProps<ComponentProps<typeof parts.ChoiceLabel>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"

  let { class: className, ...rest }: QuestionnaireChoiceLabelProps = $props()
</script>

<parts.ChoiceLabel {...rest} class={cn(className)} />
