<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type EmptyHeaderProps = PartProps<ComponentProps<typeof parts.Header>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: EmptyHeaderProps = $props()

  const base = "flex max-w-[320px] flex-col items-center gap-1.5"
</script>

<parts.Header {...rest} class={cn(base, className)} children={content} />
