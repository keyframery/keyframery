<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  type OwnProps = { show?: "used" | "left" }

  export type InputGroupCountProps = Omit<PartProps<ComponentProps<typeof parts.Count>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* How many characters the control holds (show="used", the default) or has left under its maxLength
     (show="left"). With maxLength set it shows "12/280" and is marked near the limit. Its digits roll. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, show, ...rest }: InputGroupCountProps = $props()

  const base = cn(
    "inline-flex items-center tabular-nums",
    "text-[12px] leading-4 text-[color:var(--input-group-muted,var(--muted-foreground))]",
    "[transition:color_calc(150ms*var(--kf-speed,1))_var(--ease-house)] data-near-limit:text-destructive motion-reduce:[transition:none]",
  )
  /* Digits keyed from the right, so the ones column stays put when a tens column arrives. */
  const digitsOf = (value: number) => String(Math.max(0, value)).split("")
</script>

<parts.Count {show} {...rest} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      <span class="inline-flex h-[1lh] overflow-hidden tabular-nums" aria-hidden="true">
        {#each digitsOf(state.value) as digit, index (digitsOf(state.value).length - index)}
          <span
            style={`--d: ${Number(digit)}`}
            class="flex flex-col [translate:0_calc(var(--d)*-1lh)] [transition:translate_calc(500ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)] motion-reduce:[transition:none]! starting:opacity-0"
          >
            {#each Array.from({ length: 10 }, (_, index) => index) as d (d)}
              <span class="h-[1lh]">{d}</span>
            {/each}
          </span>
        {/each}
      </span>
      {#if state.max && show !== 'left'}
        <span aria-hidden="true">/{state.max}</span>
      {/if}
      <span class="sr-only">{show === "left" ? `${state.value} characters left` : `${state.length} characters${state.max ? ` of ${state.max}` : ""}`}</span>
    {/if}
  {/snippet}
</parts.Count>
