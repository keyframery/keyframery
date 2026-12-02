<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardHeaderProps = PartProps<ComponentProps<typeof parts.Header>>
</script>

<script lang="ts">
  /* Inside the header the title leads the description. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardHeaderProps = $props()

  const base = "[&>*]:animate-[kf-card-part_calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:[&>*]:animate-none [&>*]:[animation-delay:calc(calc(110ms*var(--kf-speed,1)*var(--kf-flourish,1))+(min(sibling-index(),10)-1)*calc(60ms*var(--kf-speed,1)*var(--kf-flourish,1)))] grid auto-rows-min grid-rows-[auto_auto] items-start gap-1 px-[var(--card-padding,1.25rem)] has-data-[slot=card-action]:grid-cols-[1fr_auto]"
</script>

<parts.Header {...rest} class={cn(base, className)} children={content} />
