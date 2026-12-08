<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { Textarea } from "$lib/components/keyframery/textarea"

  export type InputGroupTextareaProps = PartProps<ComponentProps<typeof Textarea>>
</script>

<script lang="ts">
  /* Keyframery's Textarea, for a group. It still grows with its text. */

  import { cn } from "$lib/utils"

  let { class: className, ...rest }: InputGroupTextareaProps = $props()

  const base = "resize-none text-[length:var(--input-group-font,var(--textarea-font,13px))] text-[color:var(--input-group-ink,var(--textarea-ink,var(--foreground)))]"
</script>

<Textarea {...rest} class={cn(base, className)} />
