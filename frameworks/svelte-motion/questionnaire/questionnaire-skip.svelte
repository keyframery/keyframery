<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { ButtonProps } from "$lib/components/keyframery/button"

  export type QuestionnaireSkipProps = PartProps<ComponentProps<typeof parts.Skip>> & { buttonProps?: ButtonProps; variant?: ButtonProps["variant"]; size?: ButtonProps["size"] }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { Button } from "$lib/components/keyframery/button"
  import { actionClass } from "./parts"
  let { buttonProps, variant = "ghost", size = "lg", class: className, children: content, ...rest }: QuestionnaireSkipProps = $props()
</script>

<parts.Skip {...rest} class={cn(actionClass, className)}>
  {#snippet children(state)}
    <Button type="button" {variant} {size} class="text-[color:var(--questionnaire-muted,var(--muted-foreground))]" {...buttonProps}>
      {#if content}{@render content(state)}{:else}Skip{/if}
    </Button>
  {/snippet}
</parts.Skip>
