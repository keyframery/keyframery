<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { parts } from "./parts"

  export type CardActionProps = PartProps<ComponentProps<typeof parts.Action>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, children: content, ...rest }: CardActionProps = $props()

  const base = "col-start-2 row-span-2 row-start-1 self-start justify-self-end"
</script>

<parts.Action {...rest} class={cn(base, className)} children={content} />
