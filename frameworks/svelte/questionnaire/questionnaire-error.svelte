<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type QuestionnaireErrorProps = Omit<PartProps<ComponentProps<typeof parts.Error>>, "name">
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { useItemName, errorClass } from "./parts"
  let { class: className, children: content, ...rest }: QuestionnaireErrorProps = $props()
  const name = useItemName("QuestionnaireError")
</script>

<parts.Error {...rest} class={cn(errorClass, className)} name={name()}>
  {#snippet children(state)}
    {#if content}{@render content(state)}{:else}Choose an answer to continue.{/if}
  {/snippet}
</parts.Error>
