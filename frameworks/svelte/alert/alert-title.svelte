<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AlertTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AlertTitleProps = $props()

  const base = "animate-[kf-alert-rise_calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none [animation-delay:calc(110ms*var(--kf-speed,1)*var(--kf-flourish,1))] col-start-2 pt-[5px] text-[13.5px] leading-[18px] font-semibold tracking-tight group-data-[variant=destructive]/alert:text-destructive"
</script>

<parts.Title {...rest} class={cn(base, className)} children={content} />
