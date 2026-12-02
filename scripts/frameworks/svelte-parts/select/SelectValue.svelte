<script module lang="ts">
  import { SelectValue as SdkSelectValue } from "@ui-sdk/svelte/select"
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type SelectValueProps = PartProps<ComponentProps<typeof SdkSelectValue>>
</script>

<script lang="ts">
  /* @@BANNER */
  import { cn } from "$lib/utils"

  let { render, class: className, ...rest }: SelectValueProps = $props()
  let ready = $state(false)
  $effect(() => {
    const timer = setTimeout(() => (ready = true), 150)
    return () => clearTimeout(timer)
  })
  const classes = @@CLASS(SelectValue)
</script>

{#snippet valueContent({ props, state, children }: Parameters<NonNullable<SelectValueProps["render"]>>[0])}
  <span {...props}>
    {#key state.placeholder ? "\u0000placeholder" : state.label}
      <span class={cn(
        "block truncate",
        ready && "[animation:kf-value-up_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)] motion-reduce:animate-none!",
      )}>
        {@render children?.(state)}
      </span>
    {/key}
  </span>
{/snippet}

<SdkSelectValue {...rest} class={cn(classes, className)} render={render ?? valueContent} />
