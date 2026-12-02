<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type DescriptionListItemProps = PartProps<ComponentProps<typeof parts.Item>>
</script>

<script lang="ts">
  /* One label with its value. Cascade: each item rises in after the one before it. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: DescriptionListItemProps = $props()

  const base = "animate-[kf-dl-in_calc(460ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] [animation-delay:calc((var(--kf-dl,0)*40ms+40ms)*var(--kf-speed,1)*var(--kf-flourish,1))] motion-reduce:animate-none flex min-w-0 flex-col gap-1 py-[var(--description-list-gap,0.75rem)] not-data-[layout=grid]:border-b not-data-[layout=grid]:border-[color:var(--description-list-rule,var(--border))] not-data-[layout=grid]:last:border-b-0 @md/dl:data-[layout=rows]:grid @md/dl:data-[layout=rows]:grid-cols-[var(--description-list-label,10rem)_minmax(0,1fr)] @md/dl:data-[layout=rows]:items-baseline @md/dl:data-[layout=rows]:gap-4"
</script>

<parts.Item {...rest} class={cn(base, className)} children={content} />
