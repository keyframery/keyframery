<script module lang="ts">
  import type { StateOf } from "@ui-sdk/core"
  import type { PartProps as SdkPartProps } from "@ui-sdk/svelte/primitive"

  import { kbdCombo } from "$lib/components/keyframery/core/kbd-core"
  import type { PartProps } from "$lib/keyframery"

  type KeyState = StateOf<typeof kbdCombo, "key">
  export type KbdComboKeyProps = PartProps<SdkPartProps<"kbd", KeyState>> & { value: string }
</script>

<script lang="ts">
  import { Part, usePart } from "@ui-sdk/svelte/primitive"

  import { cn } from "$lib/utils"
  import { kbdMotion } from "./parts"

  let { value, class: className, children: content, ...rest }: KbdComboKeyProps = $props()
  const key = usePart(kbdCombo, "key", () => ({ value }))
</script>

{#snippet keyContent(state: KeyState)}
  {#if content}{@render content(state)}{:else}{state.label}{/if}
{/snippet}

{#if key.present}
  <Part tag="kbd" part={key} props={{ ...rest, class: cn(kbdMotion, className), children: keyContent }} />
{/if}
