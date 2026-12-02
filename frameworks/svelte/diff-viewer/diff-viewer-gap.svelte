<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, cascade } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerGapProps = Omit<PartProps<ComponentProps<typeof parts.Gap>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* A folded run after the last hunk. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerGapProps = $props()

  const base = cn(cascade)
</script>

<parts.Gap {value} {...rest} class={cn(base, className)} children={content} />
