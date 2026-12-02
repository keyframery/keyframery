<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type EmptyContentProps = PartProps<ComponentProps<typeof parts.Content>>
</script>

<script lang="ts">
  /* Each action rises on its own beat after the description. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: EmptyContentProps = $props()

  const base = "*:animate-[kf-empty-rise_calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] *:[animation-delay:calc((230ms+(min(sibling-index(),6)-1)*60ms)*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:*:animate-none flex w-full max-w-[320px] min-w-0 flex-wrap items-center justify-center gap-2 text-[13px]"
</script>

<parts.Content {...rest} class={cn(base, className)} children={content} />
