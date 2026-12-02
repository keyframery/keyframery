<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type EmptyTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: EmptyTitleProps = $props()

  const base = "animate-[kf-empty-rise_calc(560ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none [animation-delay:calc(110ms*var(--kf-speed,1)*var(--kf-flourish,1))] text-[length:var(--empty-font,15px)] leading-tight font-semibold tracking-tight"
</script>

<parts.Title {...rest} class={cn(base, className)} children={content} />
