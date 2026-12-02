<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuContextTrigger as SdkTrigger } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"
  import { useMenuPart } from "./context"

  export type MenuContextTriggerProps = PartProps<ComponentProps<typeof SdkTrigger>>

  const ring = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuContextTriggerProps = $props()

  useMenuPart("context")
</script>

<SdkTrigger {...rest} class={cn(ring, className)} />
