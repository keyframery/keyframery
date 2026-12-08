<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { parts, cursorClass } from "./parts"

  export type SparklineCursorProps = PartProps<ComponentProps<typeof parts.Cursor>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: SparklineCursorProps = $props()

</script>

<parts.Cursor {...rest} class={cn(cursorClass, className)} />
