<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, cascade } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerHunkHeaderProps = Omit<PartProps<ComponentProps<typeof parts.HunkHeader>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* The row above a hunk: its fold, its range and the review actions. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerHunkHeaderProps = $props()

  const base = cn(cascade)
</script>

<parts.HunkHeader {value} {...rest} class={cn(base, className)} children={content} />
