<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { type PartProps } from "$lib/keyframery"
  import { gridClass, groupClass, StatGroupGrid, StatGroupRoot } from "./parts"

  type OwnProps = { gridClassName?: string }

  export type StatGroupProps = Omit<PartProps<ComponentProps<typeof StatGroupRoot>>, keyof OwnProps> & OwnProps
</script>

<script lang="ts">
  /* Several stats as one object. Name it with `aria-label`. Its content goes in its grid. */

  import { cn } from "$lib/utils"

  let { class: className, children: content, gridClassName, ...rest }: StatGroupProps = $props()
</script>

<StatGroupRoot {...rest} class={cn(groupClass, className)}>
  <StatGroupGrid class={cn(gridClass, gridClassName)} children={content} />
</StatGroupRoot>
