<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"

  export type MessageScrollerItemProps = PartProps<ComponentProps<typeof parts.Item>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"
  import { parts } from "./parts"
  import { itemClass } from "./parts"
  let { class: className, ...rest }: MessageScrollerItemProps = $props()
</script>

<parts.Item {...rest} class={cn(itemClass, className)} />
