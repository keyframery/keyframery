<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import type { ButtonProps } from "$lib/components/keyframery/button"

  export type QuestionnairePreviousProps = PartProps<ComponentProps<typeof parts.Previous>> & { buttonProps?: ButtonProps; variant?: ButtonProps["variant"]; size?: ButtonProps["size"] }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { Button } from "$lib/components/keyframery/button"
  import { actionClass } from "./parts"
  let { buttonProps, variant = "ghost", size = "lg", class: className, children: content, ...rest }: QuestionnairePreviousProps = $props()
</script>

<parts.Previous {...rest} class={cn(actionClass, className)}>
  {#snippet children(state)}
    <Button type="button" {variant} {size} {...buttonProps}>
      {#if content}{@render content(state)}{:else}Back{/if}
    </Button>
  {/snippet}
</parts.Previous>
