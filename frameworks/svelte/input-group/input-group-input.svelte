<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Input } from "$lib/components/keyframery/input"

  export type InputGroupInputProps = PartProps<ComponentProps<typeof Input>>
</script>

<script lang="ts">
  /* Keyframery's Input, for a group. */

  import { cn } from "$lib/utils"

  let { class: className, ...rest }: InputGroupInputProps = $props()

  const base = "min-w-0 text-[length:var(--input-group-font,var(--input-font,13px))] text-[color:var(--input-group-ink,var(--input-ink,var(--foreground)))]"
</script>

<Input {...rest} class={cn(base, className)} />
