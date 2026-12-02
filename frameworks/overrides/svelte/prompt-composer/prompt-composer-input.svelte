<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type PromptComposerInputProps = PartProps<ComponentProps<typeof Textarea>>
</script>

<script lang="ts">
  import { Textarea } from "@ui-sdk/svelte/textarea"
  import { TriggerMenuInput } from "@ui-sdk/svelte/trigger-menu"
  import { cn } from "$lib/utils"
  import { inputMotion } from "./parts"

  let { value = $bindable(), defaultValue, autoResize = true, controller, onValueChange, children, render: renderInput, class: className, ...rest }: PromptComposerInputProps = $props()
</script>

<TriggerMenuInput {...rest} data-slot="prompt-composer-input" class={cn(inputMotion, className)}>
  {#snippet render({ props })}
    <Textarea {...props} {autoResize} bind:value {defaultValue} {controller} {onValueChange} {children} render={renderInput} />
  {/snippet}
</TriggerMenuInput>
