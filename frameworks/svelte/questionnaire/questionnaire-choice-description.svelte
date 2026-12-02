<script module lang="ts">
  import type { HTMLAttributes } from "svelte/elements"
  export type QuestionnaireChoiceDescriptionProps = HTMLAttributes<HTMLSpanElement>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children, ...rest }: QuestionnaireChoiceDescriptionProps = $props()
</script>

<span {...rest} class={cn("text-[12px] text-[color:var(--questionnaire-muted,var(--muted-foreground))]", className)}>{@render children?.()}</span>
