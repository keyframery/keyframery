<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import { MenuSeparator as SdkPart } from "@ui-sdk/svelte/menu"
  import type { PartProps } from "$lib/keyframery"
  import { cn } from "$lib/utils"

  export type MenuSeparatorProps = PartProps<ComponentProps<typeof SdkPart>>

  const baseClass = "-mx-1.5 my-1.5 h-px bg-border"
</script>

<script lang="ts">
  let { class: className, ...rest }: MenuSeparatorProps = $props()
</script>

<SdkPart {...rest} class={cn(baseClass, className)} />
