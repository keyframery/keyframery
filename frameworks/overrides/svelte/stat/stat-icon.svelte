<script module lang="ts">
  import type { ComponentProps } from "svelte"
  import type { PartProps } from "$lib/keyframery"
  import { statParts, iconClass } from "./parts"

  export type StatIconProps = PartProps<ComponentProps<typeof statParts.Icon>>
</script>

<script lang="ts">
  import { cn } from "$lib/utils"

  let { class: className, ...rest }: StatIconProps = $props()

</script>

<statParts.Icon {...rest} class={cn(iconClass, className)} />
