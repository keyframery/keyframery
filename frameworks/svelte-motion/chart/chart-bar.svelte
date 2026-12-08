<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  export type ChartBarProps = PartProps<ComponentProps<typeof parts.Bar>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts, barMotion } from "./parts"

  let { class: className, ...rest }: ChartBarProps = $props()
</script>

<parts.Bar {...rest} class={cn(barMotion, className)} />
