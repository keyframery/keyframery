<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type AlertDescriptionProps = PartProps<ComponentProps<typeof parts.Description>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: AlertDescriptionProps = $props()

  const base = "animate-[kf-alert-rise_calc(480ms*var(--kf-speed,1)*var(--kf-flourish,1))_var(--ease-spring)_backwards] motion-reduce:animate-none [animation-delay:calc(170ms*var(--kf-speed,1)*var(--kf-flourish,1))] col-start-2 grid justify-items-start gap-1.5 text-[length:var(--alert-font,13px)] leading-[1.5] text-[color:var(--alert-muted,var(--muted-foreground))] [&_p]:leading-[1.5]"
</script>

<parts.Description {...rest} class={cn(base, className)} children={content} />
