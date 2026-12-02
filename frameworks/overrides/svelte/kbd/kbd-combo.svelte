<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { kbdKey, KbdComboRoot } from "./parts"

  type OwnProps = {
    /** The keys, in order: names like "mod", "shift", "alt", "enter", "escape", or a character. */
    keys: string[]
    /** Sinks every key, one after another. */
    pressed?: boolean
    /** Sinks each key while it is held on the real keyboard. */
    listen?: boolean
    /** Class names for each key. */
    kbdClassName?: string
  }

  export type KbdComboProps = Omit<PartProps<ComponentProps<typeof KbdComboRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A shortcut: a row of keys that sink together (`pressed`) or follow the real keyboard (`listen`). */

  import { cn } from "$lib/utils"
  import KbdComboKey from "./kbd-combo-key.svelte"

  let { class: className, children: content, keys, pressed, listen, kbdClassName, ...rest }: KbdComboProps = $props()

  /* In sequence: each key sinks a beat after the one before it; all pop back together. The stagger
     scales with --kf-flourish. */
  const base = cn(
    "inline-flex items-center",
    "data-pressed:[&>[data-slot=kbd-combo-key]]:[transition-delay:calc((min(sibling-index(),6)-1)*calc(70ms*var(--kf-speed,1))*var(--kf-flourish,1))]",
    "gap-1",
  )
  const keyClass = $derived(cn(kbdKey, kbdClassName))
</script>

<KbdComboRoot {...rest} {keys} {pressed} {listen} class={cn(base, className)}>
  {#snippet children(state)}
    {#if content}
      {@render content(state)}
    {:else}
      {#each keys as key (key)}
        <KbdComboKey value={key} class={keyClass} />
      {/each}
    {/if}
  {/snippet}
</KbdComboRoot>
