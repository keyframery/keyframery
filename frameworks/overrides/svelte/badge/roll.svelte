<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { rollParts } from "./parts"

  export type RollProps = PartProps<ComponentProps<typeof rollParts.Root>> & { text: string }
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: RollProps = $props()
  const digits = Array.from({ length: 10 }, (_, digit) => digit)
  const rootClass = "inline-flex h-[1lh] overflow-hidden whitespace-pre tabular-nums [mask-image:linear-gradient(transparent,black_18%,black_82%,transparent)]"
  const digitClass = "flex flex-col transition-[translate] duration-[calc(520ms*var(--kf-speed,1)*var(--kf-flourish,1))] ease-spring [translate:0_calc(var(--d)*-1lh)] starting:[translate:0_1lh] motion-reduce:transition-none!"
</script>

<rollParts.Root {...rest} class={cn(rootClass, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#each state.places as place (place)}
        {@const char = state.text.charAt(state.text.length - Number(place))}
        <rollParts.Digit value={place} class={/\d/.test(char) ? digitClass : undefined}>
          {#snippet children(digit)}
            {#if digit.digit === undefined}
              {digit.char}
            {:else}
              {#each digits as value (value)}
                <span class="h-[1lh]">{value}</span>
              {/each}
            {/if}
          {/snippet}
        </rollParts.Digit>
      {/each}
    {/if}
  {/snippet}
</rollParts.Root>
