<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardTitleProps = PartProps<ComponentProps<typeof parts.Title>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardTitleProps = $props()

  const base = "text-[15px] leading-5 font-semibold tracking-tight"
</script>

<parts.Title {...rest} class={cn(base, className)} children={content} />
