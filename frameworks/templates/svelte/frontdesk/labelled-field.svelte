<script lang="ts">
  /* A label, a control, an optional hint and an error that shows while `error` is set. */
  import type { Snippet } from "svelte"

  import { Field, FieldDescription, FieldError, FieldLabel } from "$lib/components/keyframery/field"
  import { cn } from "$lib/utils"

  let { label, hint, error, children, class: className, name }: {
    label: string | Snippet
    hint?: string | Snippet
    error?: string | null
    children: Snippet
    class?: string
    name?: string
  } = $props()
</script>

<Field {name} invalid={!!error} class={cn("flex min-w-0 flex-col gap-1.5", className)}>
  <FieldLabel>
    {#if typeof label === "function"}{@render label()}{:else}{label}{/if}
  </FieldLabel>
  {@render children()}
  {#if hint && !error}
    <FieldDescription>
      {#if typeof hint === "function"}{@render hint()}{:else}{hint}{/if}
    </FieldDescription>
  {/if}
  {#if error}<FieldError>{error}</FieldError>{/if}
</Field>
