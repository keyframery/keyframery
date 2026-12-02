<script module lang="ts">
  import { MenuSubContent, type MenuSubContentProps } from "../menu"

  export type ContextMenuSubContentProps<Payload = unknown> = MenuSubContentProps<Payload>
</script>

<script lang="ts" generics="Payload = unknown">
  import { cn } from "$lib/utils"
  import { contextTheme } from "./classes"

  let { class: className, ...rest }: ContextMenuSubContentProps<Payload> = $props()
</script>

<MenuSubContent {...rest} class={cn(contextTheme, className)} />
