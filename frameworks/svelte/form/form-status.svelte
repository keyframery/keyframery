<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type FormStatusProps = PartProps<ComponentProps<typeof parts.Status>>
</script>

<script lang="ts">
  /* One line about the whole submission. It opens its own height and rises in out of a blur, as a field's
     error does. With no slot it shows the message `submit` returned. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: FormStatusProps = $props()

  const base = cn(
    "overflow-hidden [interpolate-size:allow-keywords]",
    "[transition:height_calc(480ms*var(--kf-speed,1))_var(--ease-house),opacity_calc(380ms*var(--kf-speed,1))_var(--ease-house),translate_calc(700ms*var(--kf-speed,1))_var(--ease-spring),filter_calc(480ms*var(--kf-speed,1))_var(--ease-house)]",
    "starting:h-0 starting:translate-y-[calc(0.75rem*var(--kf-flourish,1))] starting:opacity-0 starting:blur-[calc(4px*var(--kf-flourish,1))]",
    "motion-reduce:[transition:none]!",
    "text-[12.5px] leading-[1.45] text-[color:var(--form-muted,var(--muted-foreground))]",
    "data-[status=error]:font-medium data-[status=error]:text-destructive",
  )
</script>

<parts.Status {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {state.message}
    {/if}
  {/snippet}
</parts.Status>
