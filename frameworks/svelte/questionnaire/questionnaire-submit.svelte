<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { ButtonProps } from "$lib/components/keyframery/button"

  export type QuestionnaireSubmitProps = PartProps<ComponentProps<typeof parts.Submit>> & { buttonProps?: ButtonProps; variant?: ButtonProps["variant"]; size?: ButtonProps["size"] }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { Button } from "$lib/components/keyframery/button"
  import { actionClass } from "./parts"
  let { buttonProps, variant = "primary", size = "lg", class: className, children: content, ...rest }: QuestionnaireSubmitProps = $props()
</script>

<parts.Submit {...rest} class={cn(actionClass, className)}>
  {#snippet children(state)}
    <Button type="submit" {variant} {size} {...buttonProps}>
      {#if content}{@render content(state)}{:else}Submit{/if}
    </Button>
  {/snippet}
</parts.Submit>
