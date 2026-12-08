<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireTitleProps = Omit<PartProps<ComponentProps<typeof parts.Title>>, "name">
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { useItemName, titleClass } from "./parts"
  let { class: className, ...rest }: QuestionnaireTitleProps = $props()
  const name = useItemName("QuestionnaireTitle")
</script>

<parts.Title {...rest} class={cn(titleClass, className)} name={name()} />
