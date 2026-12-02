<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { ButtonProps } from "$lib/components/keyframery/button"

  export type QuestionnaireNextProps = PartProps<ComponentProps<typeof parts.Next>> & { buttonProps?: ButtonProps; variant?: ButtonProps["variant"]; size?: ButtonProps["size"] }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { Button, ButtonArrow } from "$lib/components/keyframery/button"
  import { actionClass } from "./parts"
  let { buttonProps, variant = "primary", size = "lg", class: className, children: content, ...rest }: QuestionnaireNextProps = $props()
</script>

<parts.Next {...rest} class={cn(actionClass, className)}>
  {#snippet children(state)}
    <Button type="button" {variant} {size} {...buttonProps}>
      {#if content}{@render content(state)}{:else}Next{/if}
      <ButtonArrow />
    </Button>
  {/snippet}
</parts.Next>
