<script module lang="ts">
  import type { ComponentProps } from "svelte"

  import type { PartProps } from "$lib/keyframery"

  import { parts } from "./parts"

  export type BadgeDotProps = PartProps<ComponentProps<typeof parts.Dot>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  import { dotClass } from "./classes"

  let { class: className, ...rest }: BadgeDotProps = $props()
</script>

<parts.Dot {...rest} class={cn(dotClass, className)} />
