<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireActionsProps = PartProps<ComponentProps<typeof parts.Actions>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { actionsClass } from "./parts"
  let { class: className, ...rest }: QuestionnaireActionsProps = $props()
</script>

<parts.Actions {...rest} class={cn(actionsClass, className)} />
