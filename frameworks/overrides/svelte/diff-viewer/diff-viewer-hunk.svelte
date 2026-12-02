<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts, cascade } from "./parts"

  type OwnProps = { value: string }

  export type DiffViewerHunkProps = Omit<PartProps<ComponentProps<typeof parts.Hunk>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* One hunk's lines; it rises in with the cascade, and dims when rejected. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, value, ...rest }: DiffViewerHunkProps = $props()

  const base = cn("relative transition-[opacity,filter] duration-[calc(240ms*var(--kf-speed,1))] ease-house motion-reduce:transition-none", cascade)
</script>

<parts.Hunk {value} {...rest} class={cn(base, className)} children={content} />
