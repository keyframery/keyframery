<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type EmptyDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: EmptyDescriptionProps = $props()

  const base = "animate-[kf-empty-rise_calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none [animation-delay:calc(170ms*var(--kf-speed,1)*var(--kf-flourish,1))] text-[13px] leading-[1.55] text-[color:var(--empty-muted,var(--muted-foreground))] [&>a]:font-medium [&>a]:text-[color:var(--empty-ink,var(--foreground))] [&>a]:underline [&>a]:underline-offset-4"
</script>

<parts.Description {...rest} class={cn(base, className)} children={content} />
